import requests

res = requests.post('http://localhost:4000/auth/register', json={
    'email': 'kunald@test.com',
    'password': 'password123',
    'name': 'Kunal'
})
print("Register:", res.status_code, res.json())

token = res.json().get('access_token')
res = requests.get('http://localhost:4000/auth/me', headers={'Authorization': f'Bearer {token}'})
print("Me:", res.status_code, res.text)
