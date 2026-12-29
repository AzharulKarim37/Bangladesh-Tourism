import { redirect } from 'next/navigation'

// Old links. Rooms are booked on the page of the hotel now.
export default async function BookStayPage({ params }) {
  redirect(`/hotels/${encodeURIComponent((await params).id)}`)
}
