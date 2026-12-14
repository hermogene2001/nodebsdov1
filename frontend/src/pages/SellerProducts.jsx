import React, { useEffect, useState } from 'react';
import { api, uploadImage } from '../api/client';
import { useAuth } from '../context/AuthContext';

const empty = { name:'', description:'', price:'', stock:'0', category_id:'', image_url:'', status:'active', is_rental:0, city:'', country:'' };
const imageSrc = (path) => path?.startsWith('http') ? path : path ? `http://localhost:4000/${path.replace(/^\//,'')}` : '';

export default function SellerProducts() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [cats, setCats] = useState([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [p, c] = await Promise.all([api('/products/mine'), api('/categories/list')]);
    setItems(p.data.products || []);
    setCats(c.data.categories || []);
  };
  useEffect(() => { if (user) load().catch(e=>setErr(e.message)); }, [user]);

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
      const payload = { ...form, price: Number(form.price), stock: Number(form.stock||0), category_id: form.category_id ? Number(form.category_id) : null };
      if (editing) await api(`/products/${editing}`, { method: 'PUT', body: JSON.stringify(payload) });
      else await api('/products', { method: 'POST', body: JSON.stringify(payload) });
      setMsg(editing ? 'Product updated.' : 'Product created.');
      setForm(empty); setEditing(null);
      await load();
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const edit = (p) => {
    setEditing(p.id);
    setForm({
      name: p.name || '', description: p.description || '', price: p.price || '', stock: p.stock ?? 0,
      category_id: p.category_id || '', image_url: p.image_url || '', status: p.status || 'active',
      is_rental: p.is_rental ? 1 : 0, city: p.city || '', country: p.country || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const del = async (id) => {
    if (!confirm('Delete this product?')) return;
    await api(`/products/${id}`, { method: 'DELETE' });
    await load();
  };

  if (!user) return <div className="container"><p>Please login.</p></div>;
  return (
    <div className="container">
      <h1>My Products</h1>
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
        <label>Product image<input type="file" accept="image/*" onChange={onFile} /></label>
        {form.image_url && <div className="product-image-edit">
          <img src={imageSrc(form.image_url)} alt="Product preview" />
          <div>
            <p className="muted small">{editing ? 'Current product image' : 'Image preview'}</p>
            <button type="button" className="btn secondary" onClick={()=>setForm(f=>({...f,image_url:''}))}>Remove image</button>
          </div>
        </div>}
        <div className="row">
          <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving...' : (editing ? 'Update product' : 'Create product')}</button>
          {editing && <button type="button" className="btn secondary" onClick={()=>{setEditing(null); setForm(empty);}}>Cancel</button>}
        </div>
      </form>

      <table className="table">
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
                <button className="btn secondary" onClick={()=>edit(p)}>Edit</button>
                <button className="btn secondary" onClick={()=>del(p.id)}>Delete</button>
              </td>
            </tr>
          ))}
          {!items.length && <tr><td colSpan="6" className="muted">No products yet.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
