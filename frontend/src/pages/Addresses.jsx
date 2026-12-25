import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Spinner, LoadingState, SkeletonTable } from '../components/Loading';

const empty = { street:'', city:'', state:'', zip_code:'', country:'', is_default:0 };
export default function Addresses() {
  const { user } = useAuth();
  const [items,setItems]=useState([]);
  const [countries,setCountries]=useState([]);
  const [states,setStates]=useState([]);
  const [cities,setCities]=useState([]);
  const [countriesLoading,setCountriesLoading]=useState(true);
  const [statesLoading,setStatesLoading]=useState(false);
  const [citiesLoading,setCitiesLoading]=useState(false);
  const [form,setForm]=useState(empty);
  const [msg,setMsg]=useState(''); const [err,setErr]=useState('');
  const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [deleting,setDeleting]=useState(null);
  const load=async()=>{ try{ setItems((await api('/addresses/my')).data.addresses||[]);}catch(e){setErr(e.message);}finally{setLoading(false);} };
  const loadCountries=async()=>{ try{ setCountries((await api('/addresses/countries')).data.countries||[]);}catch(e){setErr(e.message);}finally{setCountriesLoading(false);} };
  useEffect(()=>{ if(user) { load(); loadCountries(); } },[user]);
  const set=(k)=>(e)=>setForm({...form,[k]: e.target.type==='checkbox' ? (e.target.checked?1:0): e.target.value});
  useEffect(()=>{
    setStates([]); setCities([]);
    if(!form.country) return;
    let active=true; setStatesLoading(true);
    api(`/addresses/states?country=${encodeURIComponent(form.country)}`)
      .then(r=>{if(active)setStates(r.data.states||[]);})
      .catch(()=>{if(active)setStates([]);})
      .finally(()=>{if(active)setStatesLoading(false);});
    return ()=>{active=false;};
  },[form.country]);
  useEffect(()=>{
    setCities([]);
    if(!form.country || !form.state || !states.some(s=>s.toLocaleLowerCase()===form.state.trim().toLocaleLowerCase())) return;
    let active=true; setCitiesLoading(true);
    api(`/addresses/cities?country=${encodeURIComponent(form.country)}&state=${encodeURIComponent(form.state)}`)
      .then(r=>{if(active)setCities(r.data.cities||[]);})
      .catch(()=>{if(active)setCities([]);})
      .finally(()=>{if(active)setCitiesLoading(false);});
    return ()=>{active=false;};
  },[form.country,form.state,states]);
  const chooseCountry=(e)=>setForm({...form,country:e.target.value,state:'',city:''});
  const chooseState=(e)=>setForm({...form,state:e.target.value,city:''});
  const submit=async(e)=>{ e.preventDefault(); setErr(''); setMsg(''); setSaving(true); try{ await api('/addresses',{method:'POST', body: JSON.stringify(form)}); setForm(empty); setMsg('Address saved'); await load(); }catch(e){setErr(e.message);}finally{setSaving(false);} };
  const del=async(id)=>{ setDeleting(id); try{ await api(`/addresses/${id}`,{method:'DELETE'}); await load(); }catch(e){setErr(e.message);}finally{setDeleting(null);} };
  if(!user) return <div className="container"><p>Please login.</p></div>;
  return (
    <div className="container narrow">
      <h1>My Addresses</h1>
      {msg && <p className="msg">{msg}</p>}{err && <p className="error">{err}</p>}
      <form className="form" onSubmit={submit} style={{marginBottom:16}}>
        <label>Street<input value={form.street} onChange={set('street')} required/></label>
        <div className="two">
          <label>State/Province<input value={form.state} onChange={chooseState} list="address-states" autoComplete="address-level1" placeholder={form.country ? (statesLoading ? 'Loading regions…' : 'Choose or enter a state/province') : 'Choose a country first'}/><datalist id="address-states">{states.map(s=><option key={s} value={s}/>)}</datalist></label>
          <label>City<input value={form.city} onChange={set('city')} list="address-cities" autoComplete="address-level2" required disabled={!form.country} placeholder={!form.country ? 'Choose a country first' : (citiesLoading ? 'Loading cities…' : 'Choose or enter a city')}/><datalist id="address-cities">{cities.map(c=><option key={c} value={c}/>)}</datalist></label>
        </div>
        <div className="two"><label>Zip/Postal<input value={form.zip_code} onChange={set('zip_code')}/></label><label>Country<select value={form.country} onChange={chooseCountry} required disabled={countriesLoading || !countries.length}><option value="" disabled>{countriesLoading ? 'Loading countries…' : 'Choose a country'}</option>{countries.map(c=><option key={c.code} value={c.name}>{c.name}</option>)}</select></label></div>
        <label style={{flexDirection:'row',alignItems:'center',gap:8}}><input type="checkbox" checked={!!form.is_default} onChange={set('is_default')} style={{width:'auto'}}/> Default address</label>
         <button className="btn" type="submit" disabled={saving}>{saving && <Spinner />} {saving ? 'Saving…' : 'Add address'}</button>
      </form>
       {loading ? <><LoadingState compact text="Loading addresses…" /><SkeletonTable rows={3} cols={3} /></> :
       <table className="table"><thead><tr><th>Address</th><th>Default</th><th></th></tr></thead>
         <tbody>{items.map(a=>(<tr key={a.id}><td>{a.street}, {a.city} {a.state} {a.zip_code} {a.country}</td><td>{a.is_default?'Yes':''}</td><td><button className="btn secondary" disabled={deleting === a.id} onClick={()=>del(a.id)}>{deleting === a.id && <Spinner />} {deleting === a.id ? 'Deleting…' : 'Delete'}</button></td></tr>))}{!items.length && <tr><td colSpan="3" className="muted">No addresses.</td></tr>}</tbody>
       </table>}
    </div>
  );
}
