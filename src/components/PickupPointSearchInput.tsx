import { Box, Button, CloseButton, Group, TextInput } from '@mantine/core'
import type { PickupPointSearchInputProps } from '../interfaces/pickup-point-search'

export const PickupPointSearchInput = ({
  value,
  onChange,
  onClear,
  onSubmit,
}: PickupPointSearchInputProps) => {
  return (
    <Box
      component="form"
      style={{
        flex: '1 1 360px',
        maxWidth: 560,
      }}
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <Group gap="xs" wrap="nowrap" align="flex-end">
        <TextInput
          label="Search place"
          placeholder="Search city or address"
          value={value}
          onChange={(event) => {
            onChange(event.currentTarget.value)
          }}
          style={{ flex: 1 }}
          rightSection={
            value ? (
              <CloseButton
                aria-label="Clear search"
                onClick={onClear}
              />
            ) : null
          }
        />

        <Button
          color="teal"
          h={36}
          type="submit"
        >
          Go
        </Button>
      </Group>
    </Box>
  )
}
