import { Button, Card, CloseButton, Group, Loader, Paper, Stack, Text, Title } from '@mantine/core'
import type { PickupPointDetailCardProps } from '../interfaces/pickup-point-card'
import type {
  PickupPointDetailOpeningHour,
  PickupPointOpeningHourTime,
} from '../interfaces/pickup-points-response'

const formatTime = (value: PickupPointOpeningHourTime | null): string | null => {
  if (!value) {
    return null
  }

  return `${String(value.hour).padStart(2, '0')}:${String(value.minute).padStart(2, '0')}`
}

const formatOpeningHour = (openingHour: PickupPointDetailOpeningHour): string => {
  const start = formatTime(openingHour.start)
  const end = formatTime(openingHour.end)

  if (!start || !end) {
    return openingHour.day
  }

  return `${openingHour.day} ${start}-${end}`
}

export const PickupPointDetailCard = ({
  pickupPoint,
  onClose,
  onSelect,
}: PickupPointDetailCardProps) => {
  return (
    <Card radius="xl" padding="lg" shadow="xl" withBorder>
      <Stack gap="md">
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <div>
            <Title order={4}>{pickupPoint.name || 'Loading pickup point'}</Title>
          </div>

          <CloseButton onClick={onClose} />
        </Group>

        {pickupPoint.isLoading ? (
          <Paper radius="lg" p="sm" withBorder>
            <Group gap="sm" wrap="nowrap">
              <Loader color="teal" size="sm" />
              <Text c="dimmed" size="sm">
                Loading pickup-point details.
              </Text>
            </Group>
          </Paper>
        ) : null}

        {pickupPoint.errorMessage ? (
          <Paper radius="lg" p="sm" withBorder>
            <Text c="red.6" size="sm">
              {pickupPoint.errorMessage}
            </Text>
          </Paper>
        ) : null}

        {pickupPoint.address ? (
          <Paper radius="lg" p="sm" withBorder>
            <Text c="dimmed" fw={700} size="xs" tt="uppercase">
              Address
            </Text>
            <Text fw={600} mt={6}>
              {pickupPoint.address.addressLine1}
            </Text>
            <Text c="dimmed" mt={4} size="sm">
              {pickupPoint.address.postalCode} {pickupPoint.address.city}, {pickupPoint.address.country}
            </Text>
          </Paper>
        ) : null}

        {pickupPoint.openingHours && pickupPoint.openingHours.length > 0 ? (
          <Paper radius="lg" p="sm" withBorder>
            <Text c="dimmed" fw={700} size="xs" tt="uppercase">
              Opening hours
            </Text>
            <Stack gap={4} mt={8}>
              {pickupPoint.openingHours.map((openingHour) => (
                <Text key={`${openingHour.day}-${formatTime(openingHour.start) ?? 'na'}`} size="sm">
                  {formatOpeningHour(openingHour)}
                </Text>
              ))}
            </Stack>
          </Paper>
        ) : null}

        <Button
          color="teal"
          disabled={Boolean(pickupPoint.isLoading || pickupPoint.errorMessage)}
          fullWidth
          mt={4}
          radius="md"
          onClick={onSelect}
        >
          Select
        </Button>
      </Stack>
    </Card>
  )
}
