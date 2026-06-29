import axios from 'axios';

const API_URL = 'http://localhost:5000/api/user';

export const fetchUserData = async (username) => {
    try {
        const response = await axios.get(`${API_URL}/${username}`);
        return response.data;
    } catch (error) {
        console.error('Error fetching user data', error);
        throw error;
    }
};

export const downloadPDF = async (username) => {
    try {
        const response = await axios.get(`${API_URL}/${username}/pdf`, {
            responseType: 'blob'
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${username}-LC-Metrics-Report.pdf`);
        document.body.appendChild(link);
        link.click();
        link.parentNode.removeChild(link);
    } catch (error) {
        console.error('Error downloading PDF', error);
    }
};
