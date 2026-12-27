# Campus Lost & Found
1. `npm install`
2. Copy `.env.example` to `.env` and set MONGO_URI and SESSION_SECRET
3. `npm start`, then open http://localhost:3000

Make yourself admin (mongosh or Atlas): `db.users.updateOne({email:"you@example.com"},{$set:{role:"admin"}})`

Note: photos are stored in public/uploads. On Render this is erased on redeploy, so use Cloudinary for production.
# campus-lost-found
