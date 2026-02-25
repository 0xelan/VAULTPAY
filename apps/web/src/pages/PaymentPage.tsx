import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Clock, 
  User, 
  AlertTriangle,
  CheckCircle,
  ExternalLink,
  ArrowRight
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { useInvoice, useUsdcBalance, useUsdcAllowance, useApproveUsdc, usePayInvoice, formatUsdcAmount } from '@/hooks/useContract'
import { useAuth } from '@/hooks/useAuth'
import { useToast } from '@/hooks/useToast'
import { InvoiceStatus } from '@/types/invoice'
import { formatCurrency, shortenAddress, getExplorerLink } from '@/lib/utils'
import { config } from '@/config'
import { VaultPayLogo } from '@/components/VaultPayLogo'

export default function PaymentPage() {
  const { id } = useParams()
  const { address, isLoggedIn, isWrongNetwork, switchToPolygon, login } = useAuth()
  const { toast } = useToast()
  const [step, setStep] = useState<'connect' | 'approve' | 'pay' | 'success'>('connect')

  const invoiceId = id ? BigInt(id) : undefined
  const { data: invoice, isLoading, error, refetch } = useInvoice(invoiceId)
  const { data: usdcBalance } = useUsdcBalance(address as `0x${string}`)
  const { data: allowance, refetch: refetchAllowance } = useUsdcAllowance(address as `0x${string}`)
  
  const { approve, isPending: isApprovePending, isConfirming: isApproveConfirming, hash: approveHash } = useApproveUsdc()
  const { payInvoice, isPending: isPayPending, isConfirming: isPayConfirming, hash: payHash, isSuccess: isPaySuccess } = usePayInvoice()

  // Determine step
  useEffect(() => {
    if (!isLoggedIn) {
      setStep('connect')
      return
    }
    
    if (invoice?.status !== InvoiceStatus.Unpaid) {
      return
    }

    if (isPaySuccess) {
      setStep('success')
      return
    }

    const hasAllowance = allowance && invoice && allowance >= invoice.usdcAmount
    if (hasAllowance) {
      setStep('pay')
    } else {
      setStep('approve')
    }
  }, [isLoggedIn, allowance, invoice, isPaySuccess])

  const handleApprove = async () => {
    if (!invoice) return
    try {
      await approve(invoice.usdcAmount)
      toast({
        title: 'Approval successful!',
        description: 'You can now proceed with payment',
        variant: 'success',
      })
      refetchAllowance()
    } catch (error: any) {
      toast({
        title: 'Approval failed',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  const handlePay = async () => {
    if (!invoiceId) return
    try {
      await payInvoice(invoiceId)
      toast({
        title: 'Payment successful!',
        description: 'Your payment has been processed',
        variant: 'success',
      })
      refetch()
    } catch (error: any) {
      toast({
        title: 'Payment failed',
        description: error.message,
        variant: 'destructive',
      })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <LoadingSpinner />
      </div>
    )
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a]">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-white mb-2">Invoice Not Found</h2>
            <p className="text-zinc-400 mb-4">
              This invoice may have been cancelled or doesn't exist.
            </p>
            <Link to="/">
              <Button>Go to Homepage</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Check if invoice is payable
  const isPayable = invoice.status === InvoiceStatus.Unpaid
  const hasEnoughBalance = usdcBalance && usdcBalance >= invoice.usdcAmount
  const isApproveLoading = isApprovePending || isApproveConfirming
  const isPayLoading = isPayPending || isPayConfirming

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white py-12 px-4">
      {/* Header */}
      <div className="max-w-lg mx-auto mb-8 text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-6">
          <VaultPayLogo size={32} />
          <span className="font-bold text-lg tracking-tight">VaultPay</span>
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-lg mx-auto"
      >
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Payment Request</CardTitle>
            <CardDescription>Invoice #{invoice.id.toString()}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Amount */}
            <div className="text-center p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <p className="text-sm text-zinc-400 mb-1">Amount Due</p>
              <p className="text-4xl font-bold text-white">
                {formatCurrency(parseFloat(formatUsdcAmount(invoice.usdcAmount)))}
              </p>
              <p className="text-sm text-zinc-500 mt-1">USDC on Polygon</p>
            </div>

            {/* Status */}
            <div className="flex justify-center">
              <StatusBadge status={invoice.status} />
            </div>

            {/* Details */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-zinc-500" />
                <div>
                  <p className="text-sm text-zinc-400">Merchant</p>
                  <a
                    href={getExplorerLink('address', invoice.merchant)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-sm text-emerald-400 hover:underline"
                  >
                    {shortenAddress(invoice.merchant, 6)}
                    <ExternalLink className="w-3 h-3 inline ml-1" />
                  </a>
                </div>
              </div>

              {Number(invoice.dueAt) > 0 && (
                <div className="flex items-center gap-3">
                  <Clock className="w-5 h-5 text-zinc-500" />
                  <div>
                    <p className="text-sm text-zinc-400">Due Date</p>
                    <p className="font-medium">
                      {new Date(Number(invoice.dueAt) * 1000).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Payment Flow */}
            {!isPayable ? (
              <div className="text-center p-4 bg-white/5 rounded-lg">
                {invoice.status === InvoiceStatus.PaidEscrowed && (
                  <div className="flex items-center justify-center gap-2 text-blue-600">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">Payment received - awaiting release</span>
                  </div>
                )}
                {invoice.status === InvoiceStatus.Released && (
                  <div className="flex items-center justify-center gap-2 text-green-600">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">Payment completed</span>
                  </div>
                )}
                {invoice.status === InvoiceStatus.Refunded && (
                  <div className="flex items-center justify-center gap-2 text-orange-600">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-medium">Payment refunded</span>
                  </div>
                )}
                {invoice.status === InvoiceStatus.Cancelled && (
                  <div className="flex items-center justify-center gap-2 text-zinc-400">
                    <AlertTriangle className="w-5 h-5" />
                    <span className="font-medium">Invoice cancelled</span>
                  </div>
                )}
                
                {payHash && (
                  <Link to={`/receipt/${id}`} className="block mt-4">
                    <Button variant="outline" className="w-full">
                      View Receipt
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <>
                {/* Wrong Network Warning */}
                {isLoggedIn && isWrongNetwork && (
                  <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                    <div className="flex items-center gap-2 text-yellow-400 mb-2">
                      <AlertTriangle className="w-5 h-5" />
                      <span className="font-medium">Wrong Network</span>
                    </div>
                    <p className="text-sm text-yellow-300/70 mb-3">
                      Please switch to Polygon network to make a payment.
                    </p>
                    <Button size="sm" onClick={switchToPolygon}>
                      Switch to Polygon
                    </Button>
                  </div>
                )}

                {/* Balance Info */}
                {isLoggedIn && !isWrongNetwork && (
                  <div className="p-4 bg-white/5 rounded-lg">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-zinc-400">Your USDC Balance</span>
                      <span className="font-mono font-medium">
                        {usdcBalance ? formatUsdcAmount(usdcBalance) : '0'} USDC
                      </span>
                    </div>
                    {!hasEnoughBalance && (
                      <p className="text-sm text-red-400 mt-2">
                        Insufficient balance. You need {formatUsdcAmount(invoice.usdcAmount)} USDC.
                      </p>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                {step === 'connect' && (
                  <Button variant="gradient" className="w-full" size="lg" onClick={login}>
                    Connect Wallet to Pay
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                )}

                {step === 'approve' && !isWrongNetwork && (
                  <div className="space-y-3">
                    <div className="text-center">
                      <p className="text-sm text-zinc-400 mb-2">Step 1 of 2: Approve USDC</p>
                      <div className="flex justify-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-emerald-500" />
                        <div className="w-3 h-3 rounded-full bg-zinc-700" />
                      </div>
                    </div>
                    <Button
                      variant="gradient"
                      className="w-full"
                      size="lg"
                      onClick={handleApprove}
                      loading={isApproveLoading}
                      disabled={!hasEnoughBalance || isApproveLoading}
                    >
                      {isApproveLoading ? 'Approving...' : 'Approve USDC'}
                    </Button>
                    {approveHash && (
                      <a
                        href={`${config.blockExplorer}/tx/${approveHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-emerald-400 hover:underline flex items-center justify-center gap-1"
                      >
                        View transaction <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {step === 'pay' && !isWrongNetwork && (
                  <div className="space-y-3">
                    <div className="text-center">
                      <p className="text-sm text-zinc-400 mb-2">Step 2 of 2: Confirm Payment</p>
                      <div className="flex justify-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-emerald-500" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500" />
                      </div>
                    </div>
                    <Button
                      variant="gradient"
                      className="w-full"
                      size="lg"
                      onClick={handlePay}
                      loading={isPayLoading}
                      disabled={!hasEnoughBalance || isPayLoading}
                    >
                      {isPayLoading ? 'Processing...' : `Pay ${formatCurrency(parseFloat(formatUsdcAmount(invoice.usdcAmount)))}`}
                    </Button>
                    {payHash && (
                      <a
                        href={`${config.blockExplorer}/tx/${payHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-emerald-400 hover:underline flex items-center justify-center gap-1"
                      >
                        View transaction <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {step === 'success' && (
                  <div className="text-center">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4"
                    >
                      <CheckCircle className="w-8 h-8 text-emerald-400" />
                    </motion.div>
                    <h3 className="text-lg font-semibold mb-2 text-white">Payment Successful!</h3>
                    <p className="text-zinc-400 text-sm mb-4">
                      Your payment has been processed and is now in escrow.
                    </p>
                    <Link to={`/receipt/${id}`}>
                      <Button variant="gradient" className="w-full">
                        View Receipt
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </Link>
                  </div>
                )}
              </>
            )}

            {/* Security Note */}
            <p className="text-xs text-center text-zinc-500">
              Payments are secured by smart contracts on Polygon. Funds are held in escrow until the merchant releases them.
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
