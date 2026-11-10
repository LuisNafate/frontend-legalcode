interface BrandProps {
  compact?: boolean
}

export function Brand({ compact = false }: BrandProps) {
  return (
    <a className="brand" href="#/registro" aria-label="LegalCode, registro">
      <span className="brand__mark" aria-hidden="true">&lt;/&gt;</span>
      {compact ? null : <span>LegalCode</span>}
    </a>
  )
}

