import { BACKEND_BASE_URL } from "../../configs/network";

const GoogleAuth = () => {
    const login = () => {
        window.location.href = `${BACKEND_BASE_URL}/auth/google`;
    };

    return (
        <button onClick={login} className="google-login-btn" type="button">
            Sign in with Google
        </button>
    );
};

export default GoogleAuth;
