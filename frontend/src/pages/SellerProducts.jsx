import React, { useEffect, useState } from 'react';
import { api, uploadImage, assetUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { LoadingState, Spinner, SkeletonTable } from '../components/Loading';

const empty = { name:'', description:'', price:'', stock:'0', category_id:'', image_url:'', status:'active', is_rental:0, city:'', country:'' };

export default function SellerProducts() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [cats, setCats] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);

  const load = async () => {
    const [p, c] = await Promise.all([api('/products/mine'), api('/categories/list')]);
    setItems(p.data.products || []);
    setCats(c.data.categories || []);
  };
  useEffect(() => { if (user) load().catch(e=>setErr(e.message)).finally(() => setLoading(false)); }, [user]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value });

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setErr(''); setMsg('');
    try {
      const r = await uploadImage(file);
      setForm(f => ({ ...f, image_url: r.data.path }));
      setMsg('Image uploaded.');
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const submit = async (e) => {
    e.preventDefault(); setErr(''); setMsg(''); setBusy(true);
    try {
      const payload = { ...form, price: Number(form.price), stock: Number(form.stock||0), category_id: form.category_id ? Number(form.category_id) : null, rights_confirmed: rightsConfirmed, rights_version: '2026-12-19' };
      if (editing) await api(`/products/${editing}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/products', { method: 'POST', body: JSON.stringify(payload) });
      setMsg(editing ? 'Product updated.' : 'Product created.');
      setForm(empty); setEditing(null);
      setRightsConfirmed(false);
      await load();
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const edit = (p) => {
    setEditing(p.id);
    setRightsConfirmed(false);
    setForm({
      name: p.name || '', description: p.description || '', price: p.price || '', stock: p.stock ?? 0,
      category_id: p.category_id || '', image_url: p.image_url || '', status: p.status || 'active',
      is_rental: p.is_rental ? 1 : 0, city: p.city || '', country: p.country || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const del = async (id) => {
    if (!confirm('Delete this product?')) return;
    setDeleting(id); setErr('');
    try { await api(`/products/${id}`, { method: 'DELETE' }); await load(); }
    catch (e) { setErr(e.message); }
    finally { setDeleting(null); }
  };

  if (!user) return <div className="container"><p>Please login.</p></div>;
  return (
    <div className="container">
      {msg && <p className="msg">{msg}</p>}
      {err && <p className="error">{err}</p>}

      <form className="form" onSubmit={submit} style={{marginBottom:24}}>
        <h3 style={{marginTop:0}}>{editing ? `Edit product #${editing}` : 'Add new product'}</h3>
        <label>Name<input value={form.name} onChange={set('name')} required /></label>
        <label>Description<textarea value={form.description} onChange={set('description')} rows={3} style={{padding:10,border:'1px solid #e5e7eb',borderRadius:8,font:'inherit'}} /></label>
        <div className="two">
          <label>Price (RWF)<input type="number" step="0.01" value={form.price} onChange={set('price')} required /></label>
          <label>Stock<input type="number" value={form.stock} onChange={set('stock')} /></label>
        </div>
        <div className="two">
          <label>Category
            <select value={form.category_id} onChange={set('category_id')}>
              <option value="">-- none --</option>
              {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Status
            <select value={form.status} onChange={set('status')}>
              <option value="active">active</option>
              <option value="inactive">inactive</option>
              <option value="pending">pending</option>
            </select>
          </label>
        </div>
        <div className="two">
          <label>City<input value={form.city} onChange={set('city')} /></label>
          <label>Country<input value={form.country} onChange={set('country')} /></label>
        </div>
        <label>Product image<input aria-label="Upload product image" type="file" accept="image/*" onChange={onFile} /></label>
        <div className="consent-check"><span>I own or have permission to use this listing text and image, and the listing is accurate. See <a href="/legal/terms">Terms &amp; conditions</a>.</span><input type="checkbox" aria-label="I confirm I have rights to the listing content and image" checked={rightsConfirmed} onChange={e=>setRightsConfirmed(e.target.checked)} required /></div>
        {form.image_url && <div className="product-image-edit">
          <img src={assetUrl(form.image_url)} alt="Product preview" />
          <div>
            <p className="muted small">{editing ? 'Current product image' : 'Image preview'}</p>
            <button type="button" className="btn secondary" onClick={()=>setForm(f=>({...f,image_url:''}))}>Remove image</button>
          </div>
        </div>}
        <div className="row">
          <button className="btn" type="submit" disabled={busy || !rightsConfirmed}>{busy && <Spinner />} {busy ? 'Saving...' : (editing ? 'Update product' : 'Create product')}</button>
          {editing && <button type="button" className="btn secondary" onClick={()=>{setEditing(null); setForm(empty); setRightsConfirmed(false);}}>Cancel editing</button>}
        </div>
      </form>

      {loading ? <><LoadingState compact text="Loading your products…" tone="seller" /><SkeletonTable rows={4} cols={6} tone="seller" /></> : <table className="table">
        <thead><tr><th>ID</th><th>Name</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {items.map(p => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>{p.name}</td>
              <td>{Number(p.price).toLocaleString()}</td>
              <td>{p.stock}</td>
              <td>{p.status}</td>
              <td style={{display:'flex',gap:8}}>
                <button className="btn secondary" aria-label={`Edit ${p.name}`} onClick={()=>edit(p)}>Edit</button>
                <button className="btn secondary" aria-label={`Delete ${p.name}`} disabled={deleting === p.id} onClick={()=>del(p.id)}>{deleting === p.id && <Spinner />} {deleting === p.id ? 'Deleting…' : 'Delete'}</button>
              </td>
            </tr>
          ))}
          {!items.length && <tr><td colSpan="6" className="muted">No products yet.</td></tr>}
        </tbody>
      </table>}
    </div>
  );
}
