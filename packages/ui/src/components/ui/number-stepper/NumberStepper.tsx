import { Text, View, type ViewProps } from 'react-native'
import { cn } from '../../../utils/cn'
import { Button, ButtonText } from '../button'

/** How close the number of a {@link NumberStepper} sits to its buttons. */
export type NumberStepperSize = 'sm' | 'md'

/** Props of {@link NumberStepper}. */
export interface NumberStepperProps extends Omit<ViewProps, 'children'> {
  /** What the number counts. Drawn above it, and names both buttons. */
  label: string
  /** The number shown. The parent owns it. */
  value: number
  /** Fires with the next number on a press. */
  onValueChange: (value: number) => void
  /** Drawn under the number, such as `lb`. */
  unit?: string
  /** How far one press moves the number. */
  step?: number
  /** The lowest number a press can reach. */
  min?: number
  /** The highest number a press can reach; without it there is none. */
  max?: number
  /** `sm` sets the number closer to its buttons. The buttons stay 52 px. */
  size?: NumberStepperSize
  /** Disables both buttons. */
  isDisabled?: boolean
  /** Additional className on the whole part. */
  className?: string
}

const gapStyles: Record<NumberStepperSize, string> = { sm: 'gap-1.5', md: 'gap-2.5' }
const figureStyles: Record<NumberStepperSize, string> = { sm: 'min-w-[50px]', md: 'min-w-[92px]' }

/** Steps of 0.1 would otherwise end in 0.30000000000000004. */
const moved = (value: number, by: number) => Math.round((value + by) * 1e6) / 1e6

/**
 * NumberStepper — a number between a less and a more button, each 52 px for a gloved hand.
 *
 * @example
 * <NumberStepper label="Load" unit="lb" value={lbs} step={5} min={5} onValueChange={setLbs} />
 */
export function NumberStepper({
  label,
  value,
  onValueChange,
  unit,
  step = 1,
  min = 0,
  max = Infinity,
  size = 'md',
  isDisabled = false,
  className,
  ...props
}: NumberStepperProps) {
  const less = moved(value, -step)
  const more = moved(value, step)
  return (
    <View {...props} className={cn('gap-stack-sm', className)}>
      {/* eslint-disable-next-line titan/no-raw-caps -- the phone app's approved label size (VW-1302) */}
      <Text className="font-body text-[15px] leading-[19px] text-text-secondary">{label}</Text>
      <View className={cn('flex-row items-center', gapStyles[size])}>
        <StepButton
          sign="−"
          label={`${label}, less`}
          isDisabled={isDisabled || less < min}
          onPress={() => onValueChange(less)}
        />
        <View className={cn('items-center', figureStyles[size])} accessibilityLiveRegion="polite">
          <Text className="font-heading text-xl font-bold text-text-primary">{value}</Text>
          {unit !== undefined && (
            <Text className="font-body text-sm text-text-secondary">{unit}</Text>
          )}
        </View>
        <StepButton
          sign="+"
          label={`${label}, more`}
          isDisabled={isDisabled || more > max}
          onPress={() => onValueChange(more)}
        />
      </View>
    </View>
  )
}

interface StepButtonProps {
  sign: '+' | '−'
  label: string
  isDisabled: boolean
  onPress: () => void
}

function StepButton({ sign, label, isDisabled, onPress }: StepButtonProps) {
  return (
    <Button
      size="xl"
      variant="subtle"
      color="neutral"
      isIconButton
      isDisabled={isDisabled}
      onPress={onPress}
      accessibilityLabel={label}
    >
      {/* eslint-disable-next-line titan/no-raw-caps -- the phone app's approved sign size (VW-1302) */}
      <ButtonText className="text-[26px]">{sign}</ButtonText>
    </Button>
  )
}
