import { useNavigate } from 'react-router-dom'
import BackButton from '../components/BackButton'
import HomeButton from '../components/HomeButton'

export default function SavedLibraryNav() {
  const navigate = useNavigate()
  function back() {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/')
  }
  return <div className="deck-select-page__top"><HomeButton />
    <BackButton onClick={back} className="deck-select-page__back" />
  </div>
}
