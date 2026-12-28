import { z } from 'zod'
import { cloudProviders, type Graph } from '../domain/models.ts'
import { cloudSourceSchema } from '../domain/decode.ts'
import { monthlyPricing } from './provisioned.ts'

export const cloudPlans = {
  aws: { name: 'AWS', sku: 'EC2 m7i.large', region: 'us-east-1', source: 'https://aws.amazon.com/ec2/pricing/on-demand/' },
  azure: { name: 'Azure', sku: 'Standard_D2s_v5', region: 'eastus', source: 'https://learn.microsoft.com/rest/api/cost-management/retail-prices/azure-retail-prices' },
  google: { name: 'Google Cloud', sku: 'e2-standard-2', region: 'us-east4', source: 'https://cloud.google.com/skus/sku-groups/on-demand-e2-vms' },
} as const
export const providerSchema = z.enum(cloudProviders)
export type Provider = z.infer<typeof providerSchema>
export const hourlyUsdSchema = z.number().positive().max(1000)
export const quoteSchema = z.discriminatedUnion('status', [
  cloudSourceSchema.extend({ status: z.literal('available'), hourlyUsd: hourlyUsdSchema }),
  z.object({ provider: providerSchema, status: z.enum(['unavailable', 'notConfigured']) }),
])
export type Quote = z.infer<typeof quoteSchema>
export const quotesSchema = z.array(quoteSchema).length(3)
  .refine(quotes => new Set(quotes.map(quote => quote.provider)).size === 3)

export function monthlyVmUsd(hourlyUsd: number) {
  return (hourlyUsd * 730).toFixed(2)
}

export function cloudPricing(graph: Graph, quote: Extract<Quote, { status: 'available' }>) {
  const monthly = monthlyVmUsd(quote.hourlyUsd)
  return {
    ...monthlyPricing(graph, { api: monthly, cache: monthly, database: monthly, loadBalancer: monthly }),
    source: { provider: quote.provider, fetchedAt: quote.fetchedAt },
  }
}
