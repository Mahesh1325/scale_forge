'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { browserClient } from '@/persistence/browser'
import { designRepository } from '@/persistence/designs'
import { inputSchema } from '@/domain/decode'
import { starterInput } from '@/domain/starter'
import type { SupabaseClient } from '@supabase/supabase-js'

function Library({client}:{client:SupabaseClient}) {
  const [items,setItems]=useState<{id:string;name:string}[]>([])
  const [current,setCurrent]=useState<{id:string;revision:number}|null>(null)
  const [name,setName]=useState('')
  const [document,setDocument]=useState('')
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    let active=true
    designRepository(client).list().then(rows=>{if(active)setItems(rows)}).catch(()=>{if(active)setMessage('Could not load saved designs.')})
    return ()=>{active=false}
  },[client])
  async function load(id:string) {
    setBusy(true)
    try {
      const {input,revision}=await designRepository(client).load(id)
      setDocument(JSON.stringify(input,null,2));setCurrent({id,revision});setMessage('Loaded revision '+revision)
    } catch {setMessage('Could not open this revision.')} finally {setBusy(false)}
  }
  async function save(e:FormEvent) {
    e.preventDefault()
    let input
    try {input=inputSchema.parse(JSON.parse(document))} catch {setMessage('Enter a valid version 1 simulation input.');return}
    const repo=designRepository(client)
    setBusy(true)
    try {
      if(current) {
        const revision=await repo.append(current.id,current.revision,input)
        setCurrent({...current,revision});setMessage('Saved revision '+revision)
      } else {
        const id=await repo.create(name,input)
        setCurrent({id,revision:1});setItems(await repo.list());setMessage('Saved revision 1')
      }
    } catch {setMessage('Save failed. Reopen the latest revision before retrying.')} finally {setBusy(false)}
  }
  return <section className="account"><h2>Architecture library</h2>
    {!current && <button disabled={busy} onClick={async()=>{
      setBusy(true)
      try {
        const template=await designRepository(client).template('single-api')
        setDocument(JSON.stringify(starterInput(template.graph),null,2));setName('Storefront')
      } catch {setMessage('Could not load the storefront template.')} finally {setBusy(false)}
    }}>Use storefront starter</button>}
    {items.length===0 && <p>No saved architectures loaded.</p>}
    {items.map(item=><button disabled={busy} key={item.id} onClick={()=>load(item.id)}>{item.name}</button>)}
    <form onSubmit={save}>
      {!current && <label>Design name<input required maxLength={160} value={name} onChange={e=>setName(e.target.value)}/></label>}
      <label>Simulation input JSON<textarea required rows={8} value={document} onChange={e=>setDocument(e.target.value)}/></label>
      <button disabled={busy}>{current?'Save next revision':'Save new architecture'}</button>
      {current && <button type="button" disabled={busy} onClick={()=>{setCurrent(null);setName('');setDocument('');setMessage('')}}>New architecture</button>}
    </form><p role="status">{message}</p>
  </section>
}

export function SavedDesigns() {
  const [client,setClient]=useState<SupabaseClient|null>(null)
  const [user,setUser]=useState<string|null>(null)
  const [message,setMessage]=useState('Checking account configuration…')
  const [busy,setBusy]=useState(false)
  useEffect(()=>{
    const connection=browserClient()
    if(!connection)return
    const {data}=connection.auth.onAuthStateChange((_event,session)=>{
      setClient(connection);setUser(session?.user.id??null);setMessage('')
    })
    return ()=>data.subscription.unsubscribe()
  },[])
  async function signIn(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(!client)return
    const form=new FormData(e.currentTarget)
    setBusy(true)
    try {
      const {error}=await client.auth.signInWithPassword({email:String(form.get('email')),password:String(form.get('password'))})
      if(error)throw error
    } catch {setMessage('Sign-in failed. Check your credentials and try again.')} finally {setBusy(false)}
  }
  async function signOut() {
    setBusy(true)
    try {const result=await client?.auth.signOut({scope:'local'});if(result?.error)throw result.error}
    catch {setMessage('Sign-out failed. Try again.')} finally {setBusy(false)}
  }
  return <div className="account"><p role="status">{message}</p>
    {client && (user ? <><button disabled={busy} onClick={signOut}>Sign out</button><Library key={user} client={client}/></> :
      <form onSubmit={signIn}><label>Email<input name="email" type="email" autoComplete="username" required/></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required/></label><button disabled={busy}>Sign in</button></form>)}
  </div>
}
