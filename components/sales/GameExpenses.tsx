'use client'
import {useState,useEffect} from 'react'
import {getSupabaseClient} from '@/lib/supabase'
import {formatCurrency} from '@/lib/utils'
import toast from 'react-hot-toast'
export default function GameExpenses({game,all,monthly}:{game:'Guess GH'|'Say Something';all:number;monthly:number}){
 const supabase=getSupabaseClient(), table=game==='Guess GH'?'guess_gh_expenses':'say_something_expenses'
 const [saving,setSaving]=useState(false),[state,setState]=useState('loading')
  type Expense = {id:string; amount:number; expense_date:string; description:string}
  const [expenses,setExpenses]=useState<Expense[]>([])
  async function recordExpense(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(saving) return
    const form=e.currentTarget, f=new FormData(form)
    setSaving(true)
    try {
      const {error}=await supabase.from(table).insert({description:String(f.get('description')).trim(),amount:Number(f.get('amount')),expense_date:f.get('date')})
      if(error) throw error
      form.reset(); toast.success('Expense recorded'); await load()
    } catch { toast.error('Could not save the expense. Check your entries and try again.') }
    finally {setSaving(false)}
  }

 async function load(){
  try {
   if(game==='Say Something'){
    const {data:{session}}=await supabase.auth.getSession()
    if(session?.user.email?.toLowerCase()!=='abcardgames@gmail.com'){setState('locked');return}
   }
   const rows:Expense[]=[]
   for(let i=0;;i+=1000){const {data,error}=await supabase.from(table).select('*').order('expense_date',{ascending:false}).order('id').range(i,i+999);if(error)throw error;rows.push(...(data??[]));if(!data||data.length<1000)break}
   setExpenses(rows);setState('ready')
  } catch {setState('error')}
 }
 useEffect(()=>{load(); const {data}=supabase.auth.onAuthStateChange(()=>{setTimeout(load,0)});return ()=>data.subscription.unsubscribe()},[game])
 const cost=(rows:Expense[])=>rows.reduce((v,e)=>v+Number(e.amount),0)
 const monthCosts=expenses.filter(e=>e.expense_date.startsWith(new Date().toISOString().slice(0,7)))
 if(state==='locked')return <section className="card p-5"><h2>Say Something expenses and profit</h2><button disabled={saving} className="btn-secondary" onClick={async()=>{setSaving(true);try{const {error}=await supabase.auth.signInWithOtp({email:'abcardgames@gmail.com',options:{emailRedirectTo:location.origin}});toast[error?'error':'success'](error?'Could not send sign-in link':'Check the AB Card Games inbox for your sign-in link')}finally{setSaving(false)}}}>Email me a sign-in link</button></section>
 if(state!=='ready')return <section className="card p-5">{state==='loading'?'Loading expenses…':<button onClick={load}>Could not load expenses. Retry</button>}</section>
 return <section className="card p-5 space-y-4"><h2 className="font-bold text-lg">{game} expenses</h2>
            <p>Profit or loss = revenue minus {game} expenses.</p>
            <div className="grid grid-cols-2 gap-3">{[['All time',all,cost(expenses)],['This month',monthly,cost(monthCosts)]].map(([period,income,out])=><div key={period}><p>{period}</p><p className="text-sm">Expenses: {formatCurrency(Number(out))}</p><strong>{Number(income)>=Number(out)?'Profit':'Loss'}: {formatCurrency(Math.abs(Number(income)-Number(out)))}</strong></div>)}</div>
            <details><summary className="cursor-pointer text-gold">Add an expense</summary><form onSubmit={recordExpense} className="space-y-3 pt-3"><label className="block">What was it for?<input className="input" name="description" maxLength={160} required placeholder="e.g. Printing cards"/></label><label className="block">Amount (GH₵)<input className="input" name="amount" type="number" min="0.01" step="0.01" required/></label><label className="block">Date paid<input className="input" type="date" name="date" defaultValue={new Date().toISOString().slice(0,10)} required/></label><button className="btn-primary" disabled={saving}>Save expense</button></form></details>
            <details><summary>Expense history ({expenses.length})</summary>{expenses.length? expenses.map(e=><p className="py-2" key={e.id}>{e.expense_date} · {e.description} · {formatCurrency(e.amount)}</p>):<p>No expenses recorded yet.</p>}</details></section>
}