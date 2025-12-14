import React from 'react';
import { Form, Input, Button, Checkbox, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom'; // 1. Importamos useNavigate
import '../Styles/login.css'; 
import axios from 'axios';

const Login = () => {
    // 2. Inicializamos useNavigate
    const navigate = useNavigate();

    const handleLogin = async (values) => {
        try {
            const response = await axios.post(
                `${process.env.REACT_APP_BACKEND_URI}usuarios/auth/login`,
                values,
                {
                    withCredentials: true,
                }
            );

            // --- CAMBIO IMPORTANTE ---
            // 3. Guardamos los datos en localStorage
            const { token, user } = response.data;
            if (token && user) {
                localStorage.setItem('token', token);
                // Guardamos el objeto de usuario completo (incluye id, nombre, rol)
                localStorage.setItem('user', JSON.stringify(user)); 
                
                message.success(`¡Bienvenido, ${user.nombre}!`);

                // 4. Usamos navigate para redirigir
                navigate('/home'); 
            } else {
                throw new Error("La respuesta del servidor no incluyó el token o los datos del usuario.");
            }

        } catch (error) {
            console.error(error);
            if (error.response && error.response.status === 401) {
                message.error('Nombre de usuario o contraseña incorrectos.');
            } else {
                message.error('Ocurrió un error al intentar iniciar sesión. Por favor, inténtalo de nuevo.');
            }
        }
    };

    const onFinish = (values) => {
        handleLogin(values);
    };

    return (
        <div className="login-container">
            <div className="login-form-container">
                <Form
                    name="normal_login"
                    className="login-form"
                    initialValues={{ remember: true }}
                    onFinish={onFinish}
                >
                    <h2 className="login-title">Iniciar Sesión</h2>
                    <Form.Item
                        name="username"
                        rules={[{ required: true, message: '¡Por favor ingresa tu nombre de usuario!' }]}
                    >
                        <Input prefix={<UserOutlined className="site-form-item-icon" />} placeholder="Nombre de usuario" />
                    </Form.Item>
                    <Form.Item
                        name="password"
                        rules={[{ required: true, message: '¡Por favor ingresa tu contraseña!' }]}
                    >
                        <Input.Password
                            prefix={<LockOutlined className="site-form-item-icon" />}
                            placeholder="Contraseña"
                        />
                    </Form.Item>
                    <Form.Item>
                        <Form.Item name="remember" valuePropName="checked" noStyle>
                            <Checkbox>Recuérdame</Checkbox>
                        </Form.Item>
                    </Form.Item>
                    <Form.Item>
                        <Button type="primary" htmlType="submit" className="login-form-button">
                            Iniciar Sesión
                        </Button>
                    </Form.Item>
                </Form>
            </div>
        </div>
    );
};

export default Login;