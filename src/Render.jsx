import React, { useState } from 'react';
import { Layout } from 'antd';
import Sidebar from './components/Sidebar';
import AppHeader from './components/Header';

const { Content } = Layout;

const Render = ({ children }) => {
    const [collapsed, setCollapsed] = useState(false);

    const toggleCollapsed = (value) => {
        setCollapsed(value);
    };

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sidebar onCollapse={toggleCollapsed} />
            <Layout style={{ marginLeft: 0, transition: 'all 0.2s' }}> 
                <AppHeader />
                <Content
                    style={{
                        padding: 0,  // SIN PADDING (Lo maneja cada página)
                        margin: 0,   // SIN MARGEN
                        minHeight: 280,
                        background: '#f0f2f5', // Fondo gris suave global
                        overflowY: 'auto', 
                        position: 'relative'
                    }}
                >
                    {/* Contenedor interno para centrar y limitar el ancho en pantallas gigantes */}
                    <div style={{ padding: '24px', maxWidth: '1600px', margin: '0 auto' }}>
                        {children}
                    </div>
                </Content>
            </Layout>
        </Layout>
    );
};

export default Render;