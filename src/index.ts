import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import * as controllers from "./Modules/controllers.index.js";
import { dbConnection } from "./DB/db.connection.js";

const app = express();  

app.use(express.json());
dbConnection();



app.use('/api/auth', controllers.authController);
app.use('/api/users', controllers.profileController);
app.use('/api/presence', controllers.presenceController);
app.use('/api/posts', controllers.postsController);
app.use('/api/comments', controllers.commentsController);
// app.use('/api/user', controllers.userController);
// app.use('/api/posts', controllers.postsController);
// app.use('/api/comments', controllers.commentsController);
// app.use('/api/reacts', controllers.reactsController);


// error handler
app.use((err: Error | null, req: Request, res: Response, next: NextFunction) => {
    
   const status = 500;
   const message = "Something went wrong";
   return res.status(status).json({ message:err?.message || message });

});






const port : number | string = process.env.PORT || 3000;

app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
});
