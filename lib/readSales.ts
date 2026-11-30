import {getSupabaseClient} from './supabase'
import type {Sale} from './types'
export async function readSales(){const rows:Sale[]=[];for(let start=0;;start+=1000){const {data,error}=await getSupabaseClient().from('sales').select('*').order('sale_date',{ascending:false}).order('id').range(start,start+999);if(error)throw error;rows.push(...(data??[]));if(!data||data.length<1000)return {data:rows}}}