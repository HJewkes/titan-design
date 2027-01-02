import React, { useId } from 'react'
import { Text, Pressable, type TextProps } from 'react-native'
import { cn } from '../../../utils/cn'
import { inheritedFace } from '../../../utils/inherited-face'
import { anchorProps } from './anchorProps'

export type LinkUnderline = 'always' | 'hover' | 'none'
export type LinkColor = 'default' | 'primary' | 'secondary' | 'inherit'

export interface LinkProps extends Omit<TextProps, 'onPress'> {
  /** URL to navigate to; on web the link renders a real `<a href>` */
  href?: string
  /** Underline behavior */
  underline?: LinkUnderline
  /** Link color */
  color?: LinkColor
  /** Whether the link opens in a new tab/window */
  isExternal?: boolean
  /** Press handler */
  onPress?: () => void
  /** Whether the link is disabled */
  isDisabled?: boolean
  /** Additional className */
  className?: string
  children?: React.ReactNode
}

const colorStyles: Record<LinkColor, string> = {
  default: 'text-text-link',
  primary: 'text-text-brand',
  secondary: 'text-text-brand-secondary',
  inherit: '',
}

const underlineStyles: Record<LinkUnderline, string> = {
  always: 'underline',
  hover: 'no-underline web:hover:underline',
  none: 'no-underline',
}

/**
 * Link component for navigation.
 *
 * @example
 * <Link href="https://example.com">Visit Site</Link>
 * <Link href="https://example.com" isExternal>External Link ↗</Link>
 * <Link onPress={() => navigate('/page')}>Go to Page</Link>
 * <Link href="/page" onPress={() => navigate('/page')}>Go to Page</Link>
 */
export function Link({
  href,
  underline = 'hover',
  color = 'default',
  isExternal = false,
  onPress,
  isDisabled = false,
  className,
  children,
  ...props
}: LinkProps) {
  const hintId = useId()
  // react-native-web leaves Enter on a `link` role to the browser, which only
  // activates a real anchor; without an href this is a focusable view, so Enter is handled here.
  const handleKeyDown = (event: { key?: string }) => {
    if (event.key === 'Enter' && href == null && !isDisabled) onPress?.()
  }

  return (
    <Pressable
      {...anchorProps({ href, isExternal, isDisabled, onPress })}
      disabled={isDisabled}
      accessibilityRole="link"
      aria-describedby={isExternal ? hintId : undefined}
      accessibilityHint={isExternal ? 'Opens in a new window' : undefined}
      {...{ onKeyDown: handleKeyDown }}
    >
      <Text
        className={cn(
          inheritedFace,
          'font-medium',
          colorStyles[color],
          underlineStyles[underline],
          isDisabled && 'opacity-50 cursor-not-allowed',
          'web:cursor-pointer active:opacity-70',
          className
        )}
        {...props}
      >
        {children}
        {isExternal && <Text aria-hidden> ↗</Text>}
      </Text>
      {isExternal && (
        <Text className="font-body" nativeID={hintId} style={{ display: 'none' }}>
          Opens in a new window
        </Text>
      )}
    </Pressable>
  )
}
