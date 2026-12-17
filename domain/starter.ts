import type { Graph, RunInput } from './models.ts'
import { monthlyPricing } from '../cost/provisioned.ts'

export function starterInput(graph:Graph):RunInput {
  return {schemaVersion:1,engineVersion:'aggregate-flow-v1',stepMs:100,durationMs:60000,seed:1,graph,
    traffic:{classes:[{id:'reads',operation:'read',fraction:1}],profile:{kind:'segments',segments:[
      {startMs:0,endMs:20000,startRps:300,endRps:300},{startMs:20000,endMs:60000,startRps:900,endRps:900}]}},
    failures:[],settings:{maxSamples:600,measurementWindows:[],healthThresholds:{warningUtilization:.8,saturationUtilization:.99,warningOccupancy:.8}},
    pricing:monthlyPricing(graph)}
}
