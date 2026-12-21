import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Profile({ inConsole = false } = {}) {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', store_name: '', business_type: '' });
  const [password, setPassword] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [loading, setLoading] = useState(true);
  const [profileMsg, setProfileMsg] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    let active = true;
    api('/users/profile')
      .then(r => {
        if (!active) return;
        const profile = r.data.user || {};
        setForm({ first_name: profile.first_name || '', last_name: profile.last_name || '', email: profile.email || '', phone: profile.phone || '', store_name: profile.store_name || '', business_type: profile.business_type || '' });
      })
      .catch(e => { if (active) setProfileError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const setField = (key) => (e) => setForm(current => ({ ...current, [key]: e.target.value }));
  const saveProfile = async (e) => {
    e.preventDefault(); setProfileError(''); setProfileMsg('');
    try {
      const r = await api('/users/profile', { method: 'PUT', body: JSON.stringify(form) });
      updateUser(r.data.user);
      setProfileMsg('Your profile has been updated.');
    } catch (err) { setProfileError(err.message); }
  };
  const changePassword = async (e) => {
    e.preventDefault(); setPasswordError(''); setPasswordMsg('');
    if (password.new_password !== password.confirm_password) { setPasswordError('The new passwords do not match.'); return; }
    try {
      const r = await api('/auth/change-password', { method: 'POST', body: JSON.stringify({ current_password: password.current_password, new_password: password.new_password }) });
      setPassword({ current_password: '', new_password: '', confirm_password: '' });
      setPasswordMsg(r.message || 'Your password has been changed.');
    } catch (err) { setPasswordError(err.message); }
  };

  if (!user) return <div className="container"><p>Please log in to manage your profile.</p></div>;
  if (loading) return <div className="container narrow"><p className="muted">Loading your profile…</p></div>;

  return <div className="container narrow profile-page">
    {!inConsole && <><span className="eyebrow">ACCOUNT SETTINGS</span><h1>My Profile</h1></>}
    <p className="muted profile-intro">Keep your contact details up to date and manage your account password.</p>
    <form className="form profile-card" onSubmit={saveProfile}>
      <div><h2>Personal information</h2><p className="muted small">Your details help buyers and sellers recognize you.</p></div>
      {profileMsg && <p className="msg">{profileMsg}</p>}{profileError && <p className="error">{profileError}</p>}
      <div className="two"><label>First name<input value={form.first_name} onChange={setField('first_name')} autoComplete="given-name" required/></label><label>Last name<input value={form.last_name} onChange={setField('last_name')} autoComplete="family-name" required/></label></div>
      <div className="two"><label>Email address<input type="email" value={form.email} onChange={setField('email')} autoComplete="email" required/></label><label>Phone number<input type="tel" value={form.phone} onChange={setField('phone')} autoComplete="tel"/></label></div>
      {user.role === 'seller' && <div className="two"><label>Store name<input value={form.store_name} onChange={setField('store_name')} required/></label><label>Business type<input value={form.business_type} onChange={setField('business_type')} required/></label></div>}
      <button className="btn" type="submit">Save profile</button>
    </form>
    <form className="form profile-card" onSubmit={changePassword}>
      <div><h2>Change password</h2><p className="muted small">Enter your current password to choose a new one.</p></div>
      {passwordMsg && <p className="msg">{passwordMsg}</p>}{passwordError && <p className="error">{passwordError}</p>}
      <label>Current password<input type="password" value={password.current_password} onChange={e=>setPassword({...password,current_password:e.target.value})} autoComplete="current-password" required/></label>
      <div className="two"><label>New password<input type="password" minLength="6" value={password.new_password} onChange={e=>setPassword({...password,new_password:e.target.value})} autoComplete="new-password" required/></label><label>Confirm new password<input type="password" minLength="6" value={password.confirm_password} onChange={e=>setPassword({...password,confirm_password:e.target.value})} autoComplete="new-password" required/></label></div>
      <button className="btn" type="submit">Update password</button>
    </form>
  </div>;
}
