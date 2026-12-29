import Link from 'next/link'
import OwnPhotos from '@/components/OwnPhotos'
import PageHeader from '@/components/PageHeader'
import { requireUser } from '@/lib/user'
import { getVisitorPhotos } from '@/lib/visitor-photos'

export const metadata = { title: 'My photos' }

export default async function MyPhotosPage() {
  const user = await requireUser('/my-photos')
  const photos = await getVisitorPhotos({ userId: user.id })

  return (
    <>
      <PageHeader title="My photos" intro="Photos you shared of places you visited. To add more, open a destination and go to “Photos by visitors”." />
      {photos?.length
        ? <OwnPhotos photos={photos} showPlace />
        : <p>You have not shared any photos yet. <Link href="/" className="btn btn-soft btn-small">Explore destinations</Link></p>}
    </>
  )
}
