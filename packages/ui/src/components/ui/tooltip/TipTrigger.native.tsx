// The native half of TipTrigger. The platform has no document to hear a tap elsewhere, so the open
// tip sits in a transparent Modal over the whole screen: any tap lands on its backdrop and closes it.
// The Modal also keeps a card that clips its content from cutting the tip.
import { useRef, useState, type ReactNode } from 'react'
import {
  Modal,
  Pressable,
  useWindowDimensions,
  View,
  type LayoutRectangle,
  type ModalProps,
} from 'react-native'

import { Surface } from '../surface'
import { tipCardPosition, type TooltipPlacement, type TriggerRect } from './tooltipPosition'
import type { TipTriggerProps } from './TipTrigger'

// iOS otherwise turns the screen upright while a Modal is open.
const ORIENTATIONS: ModalProps['supportedOrientations'] = [
  'portrait',
  'portrait-upside-down',
  'landscape-left',
  'landscape-right',
]

interface TipModalProps {
  anchor: TriggerRect
  placement: TooltipPlacement
  onClose: () => void
  children: ReactNode
}

function TipModal({ anchor, placement, onClose, children }: TipModalProps) {
  const screen = useWindowDimensions()
  const [card, setCard] = useState<LayoutRectangle | null>(null)
  const at = card ? tipCardPosition({ anchor, card, screen, placement }) : { left: 0, top: 0 }
  return (
    <Modal transparent visible onRequestClose={onClose} supportedOrientations={ORIENTATIONS}>
      <View className="flex-1" onAccessibilityEscape={onClose}>
        <Pressable
          className="absolute inset-0"
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          testID="tip-backdrop"
        />
        <View
          testID="tip-card"
          pointerEvents="none"
          onLayout={(event) => setCard(event.nativeEvent.layout)}
          // Its size is known only after one layout, so it is hidden until it can be placed.
          style={{ position: 'absolute', ...at, opacity: card ? 1 : 0 }}
        >
          <Surface
            elevation={4}
            rounded={false}
            className="px-inset-md py-inset-sm rounded-md max-w-xs"
          >
            {children}
          </Surface>
        </View>
      </View>
    </Modal>
  )
}

/** A tap opens the tip; a second tap, a tap elsewhere, Android's back or a turned screen closes it. */
export function TipTrigger({
  content,
  label,
  placement = 'top',
  style,
  pressableStyle,
  testID,
  children,
}: TipTriggerProps) {
  const [anchor, setAnchor] = useState<(TriggerRect & { screen: string }) | null>(null)
  const trigger = useRef<View>(null)
  const { width: screenWidth, height: screenHeight } = useWindowDimensions()
  const screen = `${String(screenWidth)}x${String(screenHeight)}`
  const close = () => setAnchor(null)
  // The trigger has moved once the screen turns or an iPad window is resized.
  if (anchor && anchor.screen !== screen) close()
  const open = () =>
    trigger.current?.measureInWindow((left, top, width, height) =>
      setAnchor({ left, top, width, height, right: left + width, bottom: top + height, screen })
    )
  return (
    <View className="relative" style={style}>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ expanded: anchor !== null }}
        onPress={open}
        style={pressableStyle ?? style}
        testID={testID}
      >
        {children}
      </Pressable>
      {!!anchor && (
        <TipModal anchor={anchor} placement={placement} onClose={close}>
          {content}
        </TipModal>
      )}
    </View>
  )
}
