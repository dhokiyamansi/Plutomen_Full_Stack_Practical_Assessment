import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { RouterProvider } from 'react-router/dom'
import { ToastContainer } from 'react-toastify'
import { AuthProvider } from '@/modules/auth/AuthProvider'
import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry once when the server failed, but not when it said no.
      retry: (failures, error) =>
        failures < 1 && !(isAxiosError(error) && error.response && error.response.status < 500),
    },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
      <ToastContainer position="bottom-right" />
    </QueryClientProvider>
  )
}

export default App
