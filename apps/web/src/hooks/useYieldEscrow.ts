import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { useCallback } from 'react'
import { parseUnits, keccak256, toBytes } from 'viem'
import { config } from '../config'
import { VAULTPAY_YIELD_ESCROW_ABI } from '../abi/v2contracts'
import { ERC20_ABI } from '../abi/contracts'

const yieldEscrowAddress = config.yieldEscrowAddress as `0x${string}`
const usdcAddress = config.usdcAddress as `0x${string}`

// =====================================================
// READ HOOKS
// =====================================================

export function useEscrow(escrowId: bigint | undefined) {
  return useReadContract({
    address: yieldEscrowAddress,
    abi: VAULTPAY_YIELD_ESCROW_ABI,
    functionName: 'getEscrow',
    args: escrowId ? [escrowId] : undefined,
    query: {
      enabled: !!escrowId && !!yieldEscrowAddress,
    },
  })
}

export function useMerchantEscrows(merchant: `0x${string}` | undefined) {
  return useReadContract({
    address: yieldEscrowAddress,
    abi: VAULTPAY_YIELD_ESCROW_ABI,
    functionName: 'getMerchantEscrows',
    args: merchant ? [merchant] : undefined,
    query: {
      enabled: !!merchant && !!yieldEscrowAddress,
    },
  })
}

export function usePayerEscrows(payer: `0x${string}` | undefined) {
  return useReadContract({
    address: yieldEscrowAddress,
    abi: VAULTPAY_YIELD_ESCROW_ABI,
    functionName: 'getPayerEscrows',
    args: payer ? [payer] : undefined,
    query: {
      enabled: !!payer && !!yieldEscrowAddress,
    },
  })
}

export function useEstimateYield(escrowId: bigint | undefined) {
  return useReadContract({
    address: yieldEscrowAddress,
    abi: VAULTPAY_YIELD_ESCROW_ABI,
    functionName: 'estimateYield',
    args: escrowId ? [escrowId] : undefined,
    query: {
      enabled: !!escrowId && !!yieldEscrowAddress,
      refetchInterval: 30000, // Refresh yield estimate every 30s
    },
  })
}

export function useProtocolStats() {
  return useReadContract({
    address: yieldEscrowAddress,
    abi: VAULTPAY_YIELD_ESCROW_ABI,
    functionName: 'getProtocolStats',
    query: {
      enabled: !!yieldEscrowAddress,
      refetchInterval: 60000,
    },
  })
}

// =====================================================
// WRITE HOOKS
// =====================================================

export function useCreateEscrow() {
  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  const createEscrow = useCallback(
    (amount: string, description: string, metadataCID: string = '') => {
      const usdcAmount = parseUnits(amount, 6)
      const memoHash = keccak256(toBytes(description))

      writeContract({
        address: yieldEscrowAddress,
        abi: VAULTPAY_YIELD_ESCROW_ABI,
        functionName: 'createEscrow',
        args: [usdcAmount, memoHash, metadataCID, description],
      })
    },
    [writeContract]
  )

  return { createEscrow, hash, isPending, isConfirming, isSuccess, error }
}

export function useFundEscrow() {
  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  const approveUsdc = useCallback(
    (amount: bigint) => {
      writeContract({
        address: usdcAddress,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [yieldEscrowAddress, amount],
      })
    },
    [writeContract]
  )

  const fundEscrow = useCallback(
    (escrowId: bigint) => {
      writeContract({
        address: yieldEscrowAddress,
        abi: VAULTPAY_YIELD_ESCROW_ABI,
        functionName: 'fundEscrow',
        args: [escrowId],
      })
    },
    [writeContract]
  )

  return { approveUsdc, fundEscrow, hash, isPending, isConfirming, isSuccess, error }
}

export function useReleaseEscrow() {
  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  const release = useCallback(
    (escrowId: bigint) => {
      writeContract({
        address: yieldEscrowAddress,
        abi: VAULTPAY_YIELD_ESCROW_ABI,
        functionName: 'release',
        args: [escrowId],
      })
    },
    [writeContract]
  )

  return { release, hash, isPending, isConfirming, isSuccess, error }
}

export function useRefundEscrow() {
  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  const refund = useCallback(
    (escrowId: bigint) => {
      writeContract({
        address: yieldEscrowAddress,
        abi: VAULTPAY_YIELD_ESCROW_ABI,
        functionName: 'refund',
        args: [escrowId],
      })
    },
    [writeContract]
  )

  return { refund, hash, isPending, isConfirming, isSuccess, error }
}

export function useCancelEscrow() {
  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  const cancelEscrow = useCallback(
    (escrowId: bigint) => {
      writeContract({
        address: yieldEscrowAddress,
        abi: VAULTPAY_YIELD_ESCROW_ABI,
        functionName: 'cancelEscrow',
        args: [escrowId],
      })
    },
    [writeContract]
  )

  return { cancelEscrow, hash, isPending, isConfirming, isSuccess, error }
}
