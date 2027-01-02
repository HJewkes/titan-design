import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { NumberStepper, type NumberStepperProps } from './NumberStepper'

const meta: Meta<typeof NumberStepper> = {
  title: 'Components/Molecules/NumberStepper',
  component: NumberStepper,
  tags: ['autodocs', 'status:candidate', '!status:review'],
  args: { label: 'Load', value: 135, unit: 'lb', step: 5, min: 5, size: 'md', isDisabled: false },
  argTypes: {
    size: { control: 'select', options: ['sm', 'md'] },
    max: { control: 'number' },
    onValueChange: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          '**Molecule.** A number between two buttons, for a hand with gloves on. Composes two ' +
          '[Button](?path=/docs/components-molecules-button--docs)s at `xl`. A button is disabled ' +
          'when its press would leave `min` to `max`. For the steps of a flow, see ' +
          '[Stepper](?path=/docs/components-molecules-stepper--docs).',
      },
    },
  },
}
export default meta
type Story = StoryObj<typeof NumberStepper>

function StepperStory({ value, ...args }: NumberStepperProps) {
  const [current, setCurrent] = useState(value)
  return <NumberStepper {...args} value={current} onValueChange={setCurrent} />
}

export const Default: Story = {
  render: function Render(args) {
    return <StepperStory key={args.value} {...args} />
  },
}
