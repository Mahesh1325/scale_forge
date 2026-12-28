import { fetchCloudQuotes } from '@/cost/provider-pricing'

export async function GET() {
  const quotes = await fetchCloudQuotes(process.env.GOOGLE_CLOUD_PRICING_API_KEY?.trim())
  return Response.json(quotes, { headers: { 'Cache-Control': 'no-store' } })
}
