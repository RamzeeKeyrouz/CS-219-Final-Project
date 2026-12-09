SimpleSchedule

Overview

SimpleSchedule is an appointment scheduling website designed to make it easier for users to manage their schedules and book appointments. Users can create an account, sign in, view their dashboard, and manage their appointments and availability.

Features

Create an Account: Users can register with their name, email, and password.

Login: Existing users can sign in to their accounts.

Dashboard: Provides an overview of the user's scheduling activity.

Appointments: Users can view, create, and cancel appointments.

Availability: Users can manage the times they are available for appointments.

Booking Page: Allows visitors to view available appointment times and book appointments.

Settings: Provides a place for users to manage their account information.

Technologies Used

HTML

CSS

JavaScript

Node.js

Express.js

MongoDB

Mongoose

bcryptjs

dotenv

Project Structure

server.js – Runs the backend server and handles API requests.

package.json – Contains project information, dependencies, and scripts.

models/ – Contains the MongoDB database models.

public/ – Contains the website's HTML, CSS, and JavaScript files.

Installation and Setup

Clone the repository:

git clone https://github.com/RamzeeKeyrouz/CS-219-Final-Project.git

Open the project folder:

cd CS-219-Final-Project

Install the required dependencies:

npm install

Create a .env file in the main project folder and add your MongoDB connection string:

MONGO_URI=your_mongodb_connection_string

Start the development server:

npm run dev

Open your browser and visit:

http://localhost:3000

Database

SimpleSchedule uses MongoDB to store application data. Mongoose is used to connect to the database and manage the data.

The project includes models for:

User: Stores user account information.

Appointment: Stores appointment details.

Availability: Stores user availability information.

Sessions: Supports session-related data.

Deployment
The application can be deployed using Render. The server uses the following start command:

npm start

A MongoDB connection string must be added as an environment variable in the Render dashboard.

Project Goal
The goal of SimpleSchedule is to provide a simple and convenient scheduling system that helps users organize appointments, manage availability, and keep track of their schedules.

Authors
Developed as a CS-219 final project.