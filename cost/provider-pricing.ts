import { z } from 'zod'
import { hourlyUsdSchema, providerSchema, type Quote } from './cloud-quotes.ts'

const awsRegion = 'US East (N. Virginia)'
const awsUrl = 'https://b0.p.awsstatic.com/pricing/2.0/meteredUnitMaps/ec2/USD/current/ec2-ondemand-without-sec-sel/' +
  encodeURIComponent(awsRegion) + '/Linux/index.json'
const azureUrl = 'https://prices.azure.com/api/retail/prices?' + new URLSearchParams({
  'api-version': '2023-01-01-preview',
  '$filter': "serviceName eq 'Virtual Machines' and armRegionName eq 'eastus' and armSkuName eq 'Standard_D2s_v5' and priceType eq 'Consumption'",
})

async function json(url: string, headers?: HeadersInit): Promise<unknown> {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8000), cache: 'no-store', redirect: 'error' })
  if (!response.ok) throw new Error('Pricing endpoint unavailable.')
  return response.json()
}

function singleRate(rates: number[]) {
  const distinct = [...new Set(rates)]
  if (distinct.length !== 1) throw new Error('Could not identify a unique on-demand rate.')
  return hourlyUsdSchema.parse(distinct[0])
}

async function awsRate() {
  const { regions } = z.object({
    regions: z.record(z.string(), z.record(z.string(), z.object({
      'Instance Type': z.string(), 'Pre Installed S/W': z.string().optional(), price: z.string(),
    }))),
  }).parse(await json(awsUrl))
  return singleRate(Object.values(regions[awsRegion] ?? {})
    .filter(item => item['Instance Type'] === 'm7i.large' && item['Pre Installed S/W'] === 'NA')
    .map(item => Number(item.price)))
}

async function azureRate() {
  const { Items, NextPageLink } = z.object({
    Items: z.array(z.object({
      productName: z.string(), meterName: z.string(), unitOfMeasure: z.string(), armSkuName: z.string(),
      armRegionName: z.string(), type: z.string(), isPrimaryMeterRegion: z.boolean(), currencyCode: z.string(),
      tierMinimumUnits: z.number(), retailPrice: z.number(),
    })),
    NextPageLink: z.string().nullish(),
  }).parse(await json(azureUrl))
  if (NextPageLink) throw new Error('Unexpected additional Azure price records.')
  return singleRate(Items.filter(item => item.productName === 'Virtual Machines Dsv5 Series' &&
    item.meterName === 'D2s v5' && item.armSkuName === 'Standard_D2s_v5' && item.armRegionName === 'eastus' &&
    item.type === 'Consumption' && item.isPrimaryMeterRegion && item.currencyCode === 'USD' &&
    item.unitOfMeasure === '1 Hour' && item.tierMinimumUnits === 0).map(item => item.retailPrice))
}

async function googleSkuRate(key: string, sku: string, unit: 'h' | 'GiBy.h') {
  const decimal = z.object({ value: z.string() })
  const { rate } = z.object({
    currencyCode: z.literal('USD'),
    rate: z.object({
      unitInfo: z.object({ unit: z.literal(unit), unitQuantity: decimal }),
      tiers: z.tuple([z.object({
        startAmount: decimal,
        listPrice: z.object({
          currencyCode: z.literal('USD'), units: z.string().regex(/^\d+$/).default('0'),
          nanos: z.int().min(0).max(999_999_999).default(0),
        }),
      })]),
    }),
  }).parse(await json(`https://cloudbilling.googleapis.com/v1beta/skus/${sku}/price`, { 'x-goog-api-key': key }))
  const [tier] = rate.tiers
  const quantity = Number(rate.unitInfo.unitQuantity.value)
  if (Number(tier.startAmount.value) !== 0 || !Number.isFinite(quantity) || quantity <= 0) {
    throw new Error('Unexpected Google Cloud pricing tier.')
  }
  return hourlyUsdSchema.parse((Number(tier.listPrice.units) + tier.listPrice.nanos / 1e9) / quantity)
}

async function googleRate(key: string) {
  const [core, memory] = await Promise.all([
    googleSkuRate(key, 'D5C5-E209-22D3', 'h'),
    googleSkuRate(key, '6D24-3682-D284', 'GiBy.h'),
  ])
  return hourlyUsdSchema.parse(2 * core + 8 * memory)
}

export function fetchCloudQuotes(googleKey: string | undefined): Promise<Quote[]> {
  return Promise.all(providerSchema.options.map(async (provider): Promise<Quote> => {
    if (provider === 'google' && !googleKey) return { provider, status: 'notConfigured' }
    try {
      const hourlyUsd = provider === 'aws' ? await awsRate() :
        provider === 'azure' ? await azureRate() : await googleRate(googleKey!)
      return { provider, status: 'available', hourlyUsd, fetchedAt: new Date().toISOString() }
    } catch {
      return { provider, status: 'unavailable' }
    }
  }))
}
