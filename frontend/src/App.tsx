import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import { ToastContainer } from 'react-toastify'
import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1 } },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ToastContainer position="bottom-right" />
    </QueryClientProvider>
  )
}

export default App
