import { createColumnHelper, rowSortingFeature, tableFeatures, type RowData } from '@tanstack/react-table'

export const features = tableFeatures({ rowSortingFeature })

/** Column ids are sent to the API as sortBy, so sortable ones must match its column names. */
export const columnsFor = <Row extends RowData>() => createColumnHelper<typeof features, Row>()
