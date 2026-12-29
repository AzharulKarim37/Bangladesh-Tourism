import Image from 'next/image'
import { heroPhoto } from '@/lib/covers'

// The frame around the log in and register forms.
export default function AuthShell({ title, children }) {
  return (
    <div className="card mx-auto grid max-w-5xl overflow-hidden lg:grid-cols-2">
      <div className="relative isolate hidden min-h-[36rem] flex-col justify-start bg-[#083a45] p-10 text-white lg:flex">
        {heroPhoto && <Image src={heroPhoto.url} alt="" fill sizes="512px" className="-z-10 object-cover" />}
        <div className="absolute inset-0 -z-10 bg-linear-to-b from-black/75 to-black/20" />
        <p className="max-w-xs text-3xl font-bold leading-tight">Your next trip starts here</p>
        <p className="mt-2 max-w-xs font-medium">Save places, plan each day and share your photos.</p>
      </div>
      <div className="flex flex-col justify-center px-5 py-10 sm:px-12">
        <h1 className="page-title mb-6">{title}</h1>
        {children}
      </div>
    </div>
  )
}
