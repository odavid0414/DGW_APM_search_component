import type { GeoJSONSource, Map, MapLayerMouseEvent } from 'maplibre-gl'
import {
  CLUSTER_CIRCLE_PAINT,
  CLUSTER_COUNT_LAYER_ID,
  CLUSTER_COUNT_LAYOUT,
  CLUSTER_COUNT_PAINT,
  CLUSTER_LAYER_ID,
  SOURCE_ID,
  UNCLUSTERED_CIRCLE_PAINT,
  UNCLUSTERED_LAYER_ID,
} from './pickup-points-map.config'
import { createFeatureCollection } from './pickup-points-map.geo'

export const getMarkersSource = (map: Map) => {
  const source = map.getSource(SOURCE_ID)

  return source && source.type === 'geojson' ? (source as GeoJSONSource) : null
}

export const addMarkersLayers = (map: Map) => {
  if (!map.getSource(SOURCE_ID)) {
    map.addSource(SOURCE_ID, {
      type: 'geojson',
      data: createFeatureCollection([]),
      cluster: true,
      clusterMaxZoom: 13,
      clusterRadius: 48,
    })
  }

  if (!map.getLayer(CLUSTER_LAYER_ID)) {
    map.addLayer({
      id: CLUSTER_LAYER_ID,
      type: 'circle',
      source: SOURCE_ID,
      filter: ['has', 'point_count'],
      paint: CLUSTER_CIRCLE_PAINT,
    })
  }

  if (!map.getLayer(CLUSTER_COUNT_LAYER_ID)) {
    map.addLayer({
      id: CLUSTER_COUNT_LAYER_ID,
      type: 'symbol',
      source: SOURCE_ID,
      filter: ['has', 'point_count'],
      layout: CLUSTER_COUNT_LAYOUT,
      paint: CLUSTER_COUNT_PAINT,
    })
  }

  if (!map.getLayer(UNCLUSTERED_LAYER_ID)) {
    map.addLayer({
      id: UNCLUSTERED_LAYER_ID,
      type: 'circle',
      source: SOURCE_ID,
      filter: ['!', ['has', 'point_count']],
      paint: UNCLUSTERED_CIRCLE_PAINT,
    })
  }
}

export const bindInteractiveCursor = (map: Map, layerId: string) => {
  const handleMouseEnter = () => {
    map.getCanvas().style.cursor = 'pointer'
  }

  const handleMouseLeave = () => {
    map.getCanvas().style.cursor = ''
  }

  map.on('mouseenter', layerId, handleMouseEnter)
  map.on('mouseleave', layerId, handleMouseLeave)

  return () => {
    map.off('mouseenter', layerId, handleMouseEnter)
    map.off('mouseleave', layerId, handleMouseLeave)
  }
}

export const handleClusterClick = async (map: Map, event: MapLayerMouseEvent) => {
  const clusterFeature = event.features?.[0]
  const clusterId = clusterFeature?.properties?.cluster_id
  const source = getMarkersSource(map)

  if (!clusterFeature || clusterFeature.geometry.type !== 'Point' || typeof clusterId !== 'number' || !source) {
    return
  }

  const expansionZoom = await source.getClusterExpansionZoom(clusterId)
  const [longitude, latitude] = clusterFeature.geometry.coordinates

  map.easeTo({
    center: [longitude, latitude],
    zoom: expansionZoom,
    duration: 600,
  })
}
