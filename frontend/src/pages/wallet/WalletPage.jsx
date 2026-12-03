import { useState, useEffect } from 'react'
import { Wallet, ArrowUpRight, ArrowDownLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { paymentApi } from '../../api/paymentApi'
import { formatCurrency, formatDate } from '../../utils/formatters'
import { Button, Input, LoadingSpinner } from '../../components/ui'

export default function WalletPage() {
  const [wallet, setWallet] = useState(null)
  const [topupAmount, setTopupAmount] = useState('500')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadWallet()
  }, [])

  const loadWallet = async () => {
    try {
      const data = await paymentApi.getWallet()
      setWallet(data)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load wallet balance.')
    } finally {
      setLoading(false)
    }
  }

  const handleTopup = async (e) => {
    e.preventDefault()
    const amountNum = Number(topupAmount)
    if (!amountNum || amountNum < 50) {
      toast.error('Minimum top-up amount is ₹50.')
      return
    }
    setSubmitting(true)
    try {
      const updated = await paymentApi.topupWallet(amountNum, 'UPI')
      setWallet(updated)
      toast.success(`Added ${formatCurrency(amountNum)} to SmartCharge Wallet!`)
    } catch (err) {
      toast.error(err.response?.data?.detail || err.response?.data?.message || 'Wallet top-up failed.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingSpinner size="lg" />

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-slate-900">SmartCharge Wallet</h1>
        <p className="text-slate-500 text-sm mt-1">Pre-fund your charging balance for zero-latency plug-and-charge</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="md:col-span-2 p-8 bg-gradient-to-br from-emerald-700 via-emerald-800 to-teal-900 rounded-3xl text-white shadow-xl shadow-emerald-900/20 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute right-0 bottom-0 translate-x-8 translate-y-8 opacity-10">
            <Wallet className="w-64 h-64" />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-widest uppercase text-emerald-200">Prepaid SmartBalance</span>
              <span className="text-xs bg-emerald-600/50 px-2.5 py-1 rounded-full font-semibold border border-emerald-400/30">
                Auto-Pay Enabled
              </span>
            </div>
            <div className="text-4xl font-black tracking-tight mt-3">
              {formatCurrency(wallet?.balance || 0)}
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-emerald-600/40 flex items-center justify-between text-xs text-emerald-200">
            <span>Total Charged: {formatCurrency(wallet?.totalCharged || 0)}</span>
            <span>Total Refunded: {formatCurrency(wallet?.totalRefunded || 0)}</span>
          </div>
        </div>

        <div className="p-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <h3 className="font-bold text-slate-900 text-sm mb-3">Add Funds</h3>
          <form onSubmit={handleTopup} className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {['200', '500', '1000'].map((amt) => (
                <button
                  type="button"
                  key={amt}
                  onClick={() => setTopupAmount(amt)}
                  className={`py-2 rounded-lg text-xs font-bold border transition ${
                    topupAmount === amt
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  ₹{amt}
                </button>
              ))}
            </div>

            <Input
              type="number"
              min="50"
              step="50"
              value={topupAmount}
              onChange={(e) => setTopupAmount(e.target.value)}
              placeholder="Custom amount"
            />

            <Button type="submit" loading={submitting} className="w-full">
              Top Up via UPI
            </Button>
          </form>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-4">Recent Wallet Activity</h3>
        {!wallet?.recentTransactions || wallet.recentTransactions.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">No wallet transactions yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {wallet.recentTransactions.map((tx) => {
              const isCredit = tx.type === 'CREDIT' || tx.type === 'REFUND'
              return (
                <div key={tx.id} className="py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center ${isCredit ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                      {isCredit ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900">{tx.description}</div>
                      <div className="text-xs text-slate-400">{formatDate(tx.createdAt)}</div>
                    </div>
                  </div>
                  <div className={`text-sm font-bold ${isCredit ? 'text-emerald-600' : 'text-slate-900'}`}>
                    {isCredit ? '+' : '-'}{formatCurrency(tx.amount)}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
