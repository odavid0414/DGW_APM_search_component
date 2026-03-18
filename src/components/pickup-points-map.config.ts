import type {
  CircleLayerSpecification,
  StyleSpecification,
  SymbolLayerSpecification,
} from 'maplibre-gl'

export const DEFAULT_CENTER: [number, number] = [19.09, 47.4979]
export const DEFAULT_ZOOM = 5

export const SOURCE_ID = 'pickup-point-markers'
export const CLUSTER_LAYER_ID = 'pickup-point-clusters'
export const CLUSTER_COUNT_LAYER_ID = 'pickup-point-cluster-count'
export const UNCLUSTERED_LAYER_ID = 'pickup-point-markers-layer'

export const MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm',
      type: 'raster',
      source: 'osm',
    },
  ],
}

export const CLUSTER_CIRCLE_PAINT: CircleLayerSpecification['paint'] = {
  'circle-color': ['step', ['get', 'point_count'], '#0f766e', 25, '#0284c7', 100, '#1d4ed8'],
  'circle-radius': ['step', ['get', 'point_count'], 18, 25, 24, 100, 30],
  'circle-stroke-width': 2,
  'circle-stroke-color': '#f8fafc',
}

export const CLUSTER_COUNT_LAYOUT: SymbolLayerSpecification['layout'] = {
  'text-field': ['get', 'point_count_abbreviated'],
  'text-size': 12,
}

export const CLUSTER_COUNT_PAINT: SymbolLayerSpecification['paint'] = {
  'text-color': '#f8fafc',
}

export const UNCLUSTERED_CIRCLE_PAINT: CircleLayerSpecification['paint'] = {
  'circle-color': '#0f766e',
  'circle-radius': 5,
  'circle-stroke-width': 2,
  'circle-stroke-color': '#f8fafc',
}
