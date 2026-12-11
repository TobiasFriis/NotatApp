
import './App.css'
import './styling/Toast.css'
import { Route, Routes } from 'react-router-dom'
import { Slide, ToastContainer } from 'react-toastify';
import RegisterPage from './pages/RegisterPage';;
import LoginPage from './pages/LoginPage';
import NotesPage from './pages/NotesPage';

function App() {

  return (
    <>
      <Routes>
        <Route path='/' element={<LoginPage />} />
        <Route path='/register' element={<RegisterPage />} />
        <Route path='/login' element={<LoginPage />} />
        <Route path='/notes' element={<NotesPage />} />
      </Routes>
      <ToastContainer
        position='bottom-right'
        autoClose={3000}
        hideProgressBar
        closeButton={false}
        newestOnTop
        transition={Slide}
        limit={3}
      />
    </>
  )
}

export default App
