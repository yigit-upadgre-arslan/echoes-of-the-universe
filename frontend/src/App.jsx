import React from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Home from './pages/Home'
import AddTrack from './pages/AddTrack'
import QueryTrack from './pages/QueryTrack'
import TrackList from './pages/TrackList'
import FloatingNotes from './components/FloatingNotes'

export default function App() {
  return (
    <BrowserRouter>
      <FloatingNotes />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/add" element={<AddTrack />} />
        <Route path="/query" element={<QueryTrack />} />
        <Route path="/tracks" element={<TrackList />} />
      </Routes>
    </BrowserRouter>
  )
}
