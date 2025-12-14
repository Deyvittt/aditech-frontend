import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Render from './Render';
import Home from './Pages/Home';
import Login from './Pages/Login';
import Register from './Pages/Register';
import Enlaces from './Pages/Enlaces';
import AddEnlace from './Pages/AddEnlace';
import ViewEnlace from './Pages/ViewEnlace';
import AddContrato from './Pages/AddContrato';
import Contratos from './Pages/Contratos';
import NotFound from "./components/NotFound";
import AddServicios from "./Pages/AddServicios";
import ViewContrato from "./Pages/ViewContrato";
import Usuarios from "./Pages/Usuarios";
import Servicios from "./Pages/Servicios";
import AllContratos from "./Pages/AllContratos";
import ViewAllContrato from "./Pages/ViewAllContrato";
import ViewServicio from "./Pages/ViewServicio";
import AllEnlaces from "./Pages/AllEnlaces";
import ViewAllEnlace from "./Pages/ViewAllEnlace";
import AddServicioP1 from "./Pages/AddServicioP1";
import AllServicios from './Pages/AllServicios'; 
import './Styles/App.css';
import { ConfigProvider } from 'antd'; 

function App() {
    return (
        <ConfigProvider
            theme={{
                token:{
                    colorPrimary: '#009885',
                    colorSuccess: '#009885',
                    colorWarning: '#D3C2B4',
                    colorError: '#AE192D',
                    colorInfo: '#009885',
                    fontFamily: "'Roboto', 'Helvetica Neue', sans-serif",
                    borderRadius: 8,
                },
                components:{
                    Layout:{ headerBg: '#ffffff', siderBg: '#001529' },
                    Card:{ boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)' },
                    Button:{ fontWeight: 600 }
                }
            }}
        >
            <Router>
                <Routes>
                    <Route path="/" element={<Navigate to="login" />} />
                    <Route path="login" element={<Login />} />
                    <Route path="register" element={<Render><Register /></Render>} />

                    <Route path="home" element={<Render><Home /></Render>} />
                    <Route path="enlaces" element={<Render><Enlaces /></Render>} />
                    <Route path="addEnlace" element={<Render><AddEnlace /></Render>} />
                    <Route path="viewEnlace/:id" element={<Render><ViewEnlace /></Render>} />
                    <Route path="contratos" element={<Render><Contratos /></Render>} />
                    <Route path="addContrato" element={<Render><AddContrato /></Render>} />
                    <Route path="addServicioP1" element={<Render><AddServicioP1/></Render>}/>
                    <Route path="addServicio/:id" element={<Render><AddServicios/></Render>}/>
                    <Route path="viewContrato/:id" element={<Render><ViewContrato/></Render>}/>
                    <Route path="usuarios" element={<Render><Usuarios/></Render>}/>
                    <Route path="servicios" element={<Render><Servicios/></Render>}/>

                    <Route path="allEnlaces" element={<Render><AllEnlaces/></Render>}/>
                    <Route path="allContratos" element={<Render><AllContratos/></Render>}/>
                    <Route path="allServicios" element={<Render><AllServicios /></Render>} />
                    
                    <Route path="viewAllContrato/:id" element={<Render><ViewAllContrato/></Render>}/>
                    
                    {/* --- CORREGIDO: 'A' Mayúscula para que coincida --- */}
                    <Route path="viewAllEnlace/:id" element={<Render><ViewAllEnlace/></Render>}/>
                    
                    <Route path="viewServicio/:id" element={<Render><ViewServicio/></Render>}/>
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </Router>
        </ConfigProvider>
    );
};

export default App;