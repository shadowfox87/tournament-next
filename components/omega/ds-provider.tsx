'use client'

import NextLink from 'next/link'
import { usePathname } from 'next/navigation'
import { OmegaHubProvider } from '@omega-hub/ds'
import { resolveImage } from './ds-image'

/** Lets the design system's links (Button, ArtCard, MediaCard…) route through Next and mark the current page, and optimizes its images. */
export const DsProvider = ({ children }: { children: React.ReactNode }) => (
  <OmegaHubProvider linkComponent={NextLink} pathname={usePathname()} resolveImage={resolveImage}>
    {children}
  </OmegaHubProvider>
)
