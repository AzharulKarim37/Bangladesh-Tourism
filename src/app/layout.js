import { Hind_Siliguri, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import Footer from '@/components/Footer'
import Header from '@/components/Header'
import InlineScript from '@/components/InlineScript'

const body = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body' })
// For Bangla letters and the taka sign, which the main typeface does not have.
const bangla = Hind_Siliguri({ subsets: ['bengali'], weight: ['400', '500', '600', '700'], variable: '--font-bangla' })

export const metadata = {
  title: { default: 'Bangladesh Tourism', template: '%s | Bangladesh Tourism' },
  description: 'Explore destinations and plan trips in Bangladesh.',
}

// Runs before the page is drawn, so dark mode never flashes white. Follows the device until the visitor chooses.
const themeScript = `(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}
if(t!=='dark'&&t!=='light')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
document.documentElement.dataset.theme=t})()`

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${body.variable} ${bangla.variable}`} suppressHydrationWarning>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body className="flex min-h-dvh flex-col print:block">
        <Header />
        <main className="wrap flex-1 py-8 print:p-0">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
