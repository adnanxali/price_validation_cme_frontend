import './globals.css'

export const metadata = {
  title: 'Price Validation',
  description: 'Price validation',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="p-4">
        <h1 className="text-xl mb-4">Price Validation</h1>
        {children}
      </body>
    </html>
  )
}