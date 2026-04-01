'use client'
import { useState } from 'react'

interface HRUser {
  _id: string
  name: string
  email: string
  role: 'superadmin' | 'hr'
  isActive: boolean
  createdAt: string
}

interface Props {
  users: HRUser[]
}

const emptyForm = { name: '', email: '', password: '', role: 'hr' as 'hr' | 'superadmin' }

export default function UserManagementPanel({ users: initial }: Props) {
  const [users, setUsers]       = useState<HRUser[]>(initial)
  const [showForm, setShowForm] = useState(false)
  const [editUser, setEditUser] = useState<HRUser | null>(null)
  const [form, setForm]         = useState(emptyForm)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')
  const [success, setSuccess]   = useState('')

  const resetForm = () => { setForm(emptyForm); setError(''); setSuccess('') }
  const update = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const openCreate = () => { resetForm(); setEditUser(null); setShowForm(true) }
  const openEdit   = (u: HRUser) => {
    setEditUser(u)
    setForm({ name: u.name, email: u.email, password: '', role: u.role })
    setError(''); setSuccess('')
    setShowForm(true)
  }
  const closeForm  = () => { setShowForm(false); setEditUser(null); resetForm() }

  // CREATE
  const handleCreate = async () => {
    if (!form.name || !form.email || !form.password) {
      setError('Name, email and password are required.'); return
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.'); return
    }
    setLoading(true); setError('')
    const res  = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Failed to create user') }
    else {
      setUsers(p => [data.user, ...p])
      setSuccess(`✅ User "${data.user.name}" created successfully!`)
      setForm(emptyForm)
      setTimeout(closeForm, 1500)
    }
    setLoading(false)
  }

  // UPDATE
  const handleUpdate = async () => {
    if (!editUser) return
    if (form.password && form.password.length < 6) {
      setError('New password must be at least 6 characters.'); return
    }
    setLoading(true); setError('')
    const payload: any = { name: form.name, email: form.email, role: form.role }
    if (form.password) payload.password = form.password

    const res  = await fetch(`/api/users/${editUser._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'Failed to update') }
    else {
      setUsers(p => p.map(u => u._id === editUser._id ? data.user : u))
      setSuccess('✅ User updated successfully!')
      setTimeout(closeForm, 1500)
    }
    setLoading(false)
  }

  // TOGGLE ACTIVE
  const toggleActive = async (u: HRUser) => {
    const res  = await fetch(`/api/users/${u._id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !u.isActive }),
    })
    const data = await res.json()
    if (res.ok) setUsers(p => p.map(x => x._id === u._id ? data.user : x))
  }

  // DELETE
  const handleDelete = async (u: HRUser) => {
    if (!confirm(`Delete user "${u.name}"? This cannot be undone.`)) return
    const res = await fetch(`/api/users/${u._id}`, { method: 'DELETE' })
    if (res.ok) setUsers(p => p.filter(x => x._id !== u._id))
    else {
      const d = await res.json()
      alert(d.error || 'Delete failed')
    }
  }

  return (
    <div className="space-y-6">

      {/* Header + Add Button */}
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">{users.length} user{users.length !== 1 ? 's' : ''} registered</p>
        <button onClick={openCreate} className="btn-primary">+ Add User</button>
      </div>

      {/* Create / Edit Form */}
      {showForm && (
        <div className="card border-2 border-blue-100">
          <h2 className="font-semibold text-gray-900 mb-4">
            {editUser ? `Edit: ${editUser.name}` : 'Create New User'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="form-label">Full Name *</label>
              <input className="form-input" value={form.name}
                onChange={e => update('name', e.target.value)} placeholder="John HR" />
            </div>
            <div>
              <label className="form-label">Email *</label>
              <input type="email" className="form-input" value={form.email}
                onChange={e => update('email', e.target.value)} placeholder="hr@company.com" />
            </div>
            <div>
              <label className="form-label">
                {editUser ? 'New Password' : 'Password *'}
                {editUser && <span className="text-gray-400 font-normal"> (leave blank to keep current)</span>}
              </label>
              <input type="password" className="form-input" value={form.password}
                onChange={e => update('password', e.target.value)}
                placeholder={editUser ? 'Leave blank to keep current' : 'Min 6 characters'} />
            </div>
            <div>
              <label className="form-label">Role *</label>
              <select className="form-input" value={form.role}
                onChange={e => update('role', e.target.value as 'hr' | 'superadmin')}>
                <option value="hr">HR (Standard Access)</option>
                <option value="superadmin">Super Admin (Full Access)</option>
              </select>
            </div>
          </div>

          {error   && <p className="text-red-600 text-sm mt-3">{error}</p>}
          {success && <p className="text-green-600 text-sm mt-3">{success}</p>}

          <div className="flex gap-3 justify-end mt-5">
            <button onClick={closeForm} className="btn-secondary">Cancel</button>
            <button onClick={editUser ? handleUpdate : handleCreate}
              disabled={loading} className="btn-primary">
              {loading ? 'Saving...' : editUser ? 'Update User' : 'Create User'}
            </button>
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100 text-left">
              <th className="px-6 py-3 font-medium text-gray-600">User</th>
              <th className="px-4 py-3 font-medium text-gray-600">Role</th>
              <th className="px-4 py-3 font-medium text-gray-600">Status</th>
              <th className="px-4 py-3 font-medium text-gray-600">Created</th>
              <th className="px-4 py-3 font-medium text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                      {u.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{u.name}</p>
                      <p className="text-xs text-gray-400">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    u.role === 'superadmin'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {u.role === 'superadmin' ? 'Super Admin' : 'HR'}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <button onClick={() => toggleActive(u)}
                    className={`px-2 py-0.5 rounded-full text-xs font-medium cursor-pointer transition ${
                      u.isActive
                        ? 'bg-green-100 text-green-700 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}>
                    {u.isActive ? '● Active' : '○ Inactive'}
                  </button>
                </td>
                <td className="px-4 py-4 text-gray-400 text-xs">
                  {new Date(u.createdAt).toLocaleDateString('en-IN')}
                </td>
                <td className="px-4 py-4">
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(u)}
                      className="text-blue-600 hover:underline text-xs font-medium">
                      Edit
                    </button>
                    <span className="text-gray-200">|</span>
                    <button onClick={() => handleDelete(u)}
                      className="text-red-500 hover:underline text-xs font-medium">
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  No users yet. Create the first one above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}