import { RouterProvider } from 'react-router'
import './App.css'
import {router} from '@routes/route';
import { AuthProvider } from '@context/AuthProvider';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import { Toaster} from 'sonner'

function App() {

  const queryClient = new QueryClient()
  return (
    <>
     <QueryClientProvider client={queryClient}>
      <Toaster position="bottom-right" />
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
     </QueryClientProvider>
    </>
  )
}

export default App
