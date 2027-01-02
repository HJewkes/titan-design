import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { View, Text } from 'react-native'
import {
  VoltrasMark,
  BluetoothIcon,
  DumbbellIcon,
  StarIcon,
  ActivityIcon,
  HistoryIcon,
  LayersIcon,
  PersonStandingIcon,
  ScaleIcon,
  AlertTriangleIcon,
  CircleCheckIcon,
  OctagonXIcon,
  CircleDashedIcon,
  TrendingDownIcon,
  CircleSlashIcon,
  AwardIcon,
  InfoIcon,
  TargetIcon,
  EqualIcon,
  ChevronsDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CheckMark,
  SearchIcon,
  PlayIcon,
  TimerIcon,
  VolumeOffIcon,
  DatabaseIcon,
  ChartIcon,
} from './icons'

const meta: Meta = {
  title: 'Foundations/Icons',
  tags: ['autodocs', 'status:candidate', '!status:review'],
  parameters: {
    docs: {
      description: {
        component:
          'The shared icon primitive — 24×24 web-`<svg>` glyphs on a common `SvgIcon` base ' +
          '(a11y contract: titled → `role="img"`, untitled → `aria-hidden`; `currentColor` inheritance). ' +
          'Reusable design-system-wide (the shell, Workout badges, etc. compose these).',
      },
    },
  },
}
export default meta
type Story = StoryObj

function Swatch({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="items-center gap-2">
      {children}
      <Text className="font-mono text-[10px] text-text-secondary">{label}</Text>
    </View>
  )
}

export const All: Story = {
  render: () => (
    <View className="flex-row gap-8 p-4 items-start">
      <Swatch label="VoltrasMark">
        <View className="text-brand-primary">
          <VoltrasMark size={28} />
        </View>
      </Swatch>
      <Swatch label="BluetoothIcon">
        <View className="text-status-success">
          <BluetoothIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="DumbbellIcon">
        <View className="text-text-primary">
          <DumbbellIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="StarIcon (fill)">
        <View className="text-brand-primary">
          <StarIcon size={28} fill="currentColor" />
        </View>
      </Swatch>
      <Swatch label="ActivityIcon">
        <View className="text-text-primary">
          <ActivityIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="HistoryIcon">
        <View className="text-text-primary">
          <HistoryIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="LayersIcon">
        <View className="text-text-primary">
          <LayersIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="PersonStandingIcon">
        <View className="text-text-primary">
          <PersonStandingIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="ScaleIcon">
        <View className="text-status-error">
          <ScaleIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="AlertTriangleIcon">
        <View className="text-status-error">
          <AlertTriangleIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="CircleCheckIcon">
        <View className="text-status-success">
          <CircleCheckIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="OctagonXIcon">
        <View className="text-status-error">
          <OctagonXIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="CircleDashedIcon">
        <View className="text-text-secondary">
          <CircleDashedIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="TrendingDownIcon">
        <View className="text-status-warning">
          <TrendingDownIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="CircleSlashIcon">
        <View className="text-status-warning">
          <CircleSlashIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="AwardIcon">
        <View className="text-status-success">
          <AwardIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="InfoIcon">
        <View className="text-status-info">
          <InfoIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="TargetIcon">
        <View className="text-brand-secondary">
          <TargetIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="EqualIcon">
        <View className="text-text-secondary">
          <EqualIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="ChevronsDownIcon">
        <View className="text-text-tertiary">
          <ChevronsDownIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="ChevronLeftIcon">
        <View className="text-text-primary">
          <ChevronLeftIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="ChevronRightIcon">
        <View className="text-text-primary">
          <ChevronRightIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="CheckMark">
        <View className="text-text-primary">
          <CheckMark size={28} />
        </View>
      </Swatch>
      <Swatch label="SearchIcon">
        <View className="text-text-primary">
          <SearchIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="DatabaseIcon">
        <View className="text-text-primary">
          <DatabaseIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="ChartIcon">
        <View className="text-text-primary">
          <ChartIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="PlayIcon">
        <View className="text-text-primary">
          <PlayIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="TimerIcon">
        <View className="text-text-primary">
          <TimerIcon size={28} />
        </View>
      </Swatch>
      <Swatch label="VolumeOffIcon">
        <View className="text-text-primary">
          <VolumeOffIcon size={28} />
        </View>
      </Swatch>
    </View>
  ),
}
