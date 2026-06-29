const axios = require('axios');

async function testQuery() {
    const query = `
    query getSubmissions($username: String!) {
        recentSubmissionList(username: $username, limit: 10) {
            id
            title
            titleSlug
            timestamp
            statusDisplay
        }
    }
    `;

    try {
        const response = await axios.post('https://leetcode.com/graphql', {
            query,
            variables: { username: 'neetcode' } // Or any user
        });
        console.log(JSON.stringify(response.data, null, 2));
    } catch (e) {
        console.error(e);
    }
}
testQuery();
