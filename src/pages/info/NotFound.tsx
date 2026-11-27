import { ButtonLink, Container, EmptyState } from '@/components/common/ui'
import { useDocumentTitle } from '@/hooks/useSeo'

export default function NotFound() {
  useDocumentTitle('Page not found')
  return (
    <Container>
      <EmptyState title="This page isn’t on the rack" body="The link may be old, or the shirt has moved. Everything else is right where you left it." action={<ButtonLink to="/shop">Shop shirts</ButtonLink>} />
    </Container>
  )
}
