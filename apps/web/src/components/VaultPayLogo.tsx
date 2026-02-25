export function VaultPayLogo({ size = 32     }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="40" height="40" rx="10" fill="#10B981" />
      <path d="M12 14L20 10L28 14V20L20 30L12 20V14Z" stroke="white" strokeWidth="2" fill="none" strokeLinejoin="round" />
      <path d="M20 10V30" stroke="white" strokeWidth="1.5" opacity="0.5" />
      <path d="M12 14L28 14" stroke="white" strokeWidth="1.5" opacity="0.5" />
      <circle cx="20" cy="18" r="3" fill="white" />
    </svg>
  )
}
