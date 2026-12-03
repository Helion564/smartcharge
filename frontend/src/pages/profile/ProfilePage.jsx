import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import useAuthStore from '../../store/authStore'
import { userApi } from '../../api/userApi'
import { authApi } from '../../api/authApi'
import { Button, Input } from '../../components/ui'

export default function ProfilePage() {
  const { user, updateUser } = useAuthStore()
  const [firstName, setFirstName] = useState(user?.first_name || '')
  const [lastName, setLastName] = useState(user?.last_name || '')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [saving, setSaving] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    userApi.getProfile()
      .then((profile) => {
        setFirstName(profile.firstName || user?.first_name || '')
        setLastName(profile.lastName || user?.last_name || '')
        setPhoneNumber(profile.phoneNumber || '')
      })
      .catch(() => {})
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const updated = await userApi.updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phoneNumber ? phoneNumber.replace(/[\s\-()]/g, '') : undefined,
      })
      updateUser({
        first_name: updated.firstName || firstName,
        last_name: updated.lastName || lastName,
      })
      toast.success('Profile updated successfully!')
    } catch (err) {
      const resData = err.response?.data
      toast.error(resData?.detail || resData?.message || 'Failed to update profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setChangingPassword(true)
    try {
      await authApi.changePassword({ currentPassword, newPassword })
      toast.success('Password changed successfully!')
      setCurrentPassword('')
      setNewPassword('')
    } catch (err) {
      const resData = err.response?.data
      const fieldErrors = resData?.errors ? Object.values(resData.errors).join(' ') : ''
      toast.error(fieldErrors || resData?.detail || resData?.message || 'Failed to change password.')
    } finally {
      setChangingPassword(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900">User Profile</h1>
        <p className="text-slate-500 text-sm mt-1">Manage your account details and security settings</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-6 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-800 font-black text-2xl flex items-center justify-center">
            {firstName ? firstName[0].toUpperCase() : 'U'}
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{firstName} {lastName}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {user?.role || 'EV_OWNER'}
              </span>
              <span className="text-xs text-slate-400">{user?.email}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="First Name"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
            <Input
              label="Last Name"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>

          <Input
            label="Phone Number"
            type="tel"
            placeholder="+919876543210"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
          />

          <Input
            label="Email Address"
            disabled
            value={user?.email || ''}
          />

          <Button type="submit" loading={saving} className="mt-2">
            Save Profile
          </Button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-4">Change Password</h3>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <div>
            <Input
              label="New Password"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <p className="mt-1 text-xs text-slate-500">
              Min 8 chars with uppercase, lowercase, number, and special char (@$!%*?&)
            </p>
          </div>
          <Button type="submit" variant="outline" loading={changingPassword}>
            Update Password
          </Button>
        </form>
      </div>
    </div>
  )
}
