import { BACKEND_BASE_URL } from "../../configs/network";

const GoogleLoginButton = () => {
    const handleLogin = () => {
        window.location.href = `${BACKEND_BASE_URL}/auth/google`;
    };

    return (
        <button onClick={handleLogin} type="button">
            Sign in with Google
        </button>
    );
};

export default GoogleLoginButton;
