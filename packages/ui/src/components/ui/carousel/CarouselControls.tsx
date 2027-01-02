import React, { useRef } from 'react'
import { Platform, Text, View } from 'react-native'

import { cn } from '../../../utils/cn'
import { ChevronLeftIcon, ChevronRightIcon } from '../../icons'
import { Button, ButtonIcon } from '../button'
import { positionText } from './carouselMath'
import type { CarouselState } from './useCarouselState'

const ICON_PX = 20

/**
 * The arrow keeps a 44pt box for the finger while its glyph sits near the top
 * of it, so the space a reader sees between the cards and the arrow is 4px
 * (owner, round 3) rather than half the leftover box. The pair adds up to 44.
 */
const LEAD_IN_CLASS = 'pt-1 pb-5'

const HIT_TARGET_CLASS = 'w-11 h-11'

interface CarouselControlsProps {
  index: number
  state: CarouselState
  loop: boolean
  onStep: (delta: number) => void
}

/** Previous arrow, "2 of 9", next arrow: centred under the slides, on the page plane. */
export function CarouselControls({ index, state, loop, onStep }: CarouselControlsProps) {
  const previousRef = useRef<View>(null)
  const nextRef = useRef<View>(null)
  // A native disabled button drops focus to the page; when a press reaches the
  // end, hand focus to the other arrow first (APG keeps focus on a control).
  const press = (delta: number) => {
    const lands = state.activeIndex + delta
    const atEnd = !loop && (lands <= 0 || lands >= state.count - 1)
    if (atEnd) focusWeb(delta > 0 ? previousRef : nextRef)
    onStep(delta)
  }
  return (
    <View className="flex-row items-start justify-center gap-inline-md">
      <CarouselArrow
        ref={previousRef}
        direction="previous"
        isDisabled={!loop && !state.canPrevious}
        onPress={() => press(-1)}
      />
      <View aria-live="polite" className={LEAD_IN_CLASS}>
        <Text
          className="font-body text-sm leading-5 text-text-secondary"
          testID="carousel-position"
        >
          {positionText(index, state.count)}
        </Text>
      </View>
      <CarouselArrow
        ref={nextRef}
        direction="next"
        isDisabled={!loop && !state.canNext}
        onPress={() => press(1)}
      />
    </View>
  )
}

function focusWeb(ref: React.RefObject<View | null>) {
  if (Platform.OS !== 'web') return
  ;(ref.current as unknown as HTMLElement | null)?.focus()
}

interface CarouselArrowProps {
  direction: 'previous' | 'next'
  isDisabled: boolean
  onPress: () => void
}

const CarouselArrow = React.forwardRef<View, CarouselArrowProps>(function CarouselArrow(
  { direction, isDisabled, onPress },
  ref
) {
  const isPrevious = direction === 'previous'
  return (
    <Button
      ref={ref}
      variant="ghost"
      isIconButton
      isDisabled={isDisabled}
      onPress={onPress}
      accessibilityLabel={isPrevious ? 'Previous slide' : 'Next slide'}
      className={cn(HIT_TARGET_CLASS, LEAD_IN_CLASS)}
      testID={`carousel-${direction}`}
    >
      <ButtonIcon as={isPrevious ? ChevronLeftIcon : ChevronRightIcon} size={ICON_PX} />
    </Button>
  )
})
