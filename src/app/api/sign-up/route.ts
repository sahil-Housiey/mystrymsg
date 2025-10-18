import dbConnect from "@/lib/dbConnect";
import UserModel from "@/model/User";
import bcrypt from "bcryptjs";
import { sendVerificationEmail } from "@/helpers/sendVerificationEmail";

export async function POST(request: Request) {
    await dbConnect()

    try {
        const { username, email, password } = await request.json()
        const existingUserVerifiedbyUserName = await UserModel.findOne({
            username, isVerified: true
        })
        if (existingUserVerifiedbyUserName) {
            return Response.json({ status: 400, success: false, message: 'Username Already in use' })
        }
        const existingUserbyEmail = await UserModel.findOne({
            email
        })

        const verifyCode = Math.floor(100000 + Math.random() * 900000).toString()
        if (existingUserbyEmail) {
            if (existingUserbyEmail.isVerified) {
                return Response.json({
                    success: false,
                    message: 'User already exist with this email'

                }, { status: 400, })
            } else {
                const hashedPassword = await bcrypt.hash(password, 10)
                existingUserbyEmail.password = hashedPassword
                existingUserbyEmail.verifyCode = verifyCode
                existingUserbyEmail.verifyCodeExpiry = new Date(Date.now() + 3600)
                await existingUserbyEmail.save()
            }
        } else {
            const hashedPassword = await bcrypt.hash(password, 10)
            const expiryDate = new Date();
            expiryDate.setHours(expiryDate.getHours() + 1)
            const newUser = new UserModel({
                username,
                email,
                password: hashedPassword,
                verifyCode,
                verifyCodeExpiry: expiryDate,
                isVerified: false,
                isAcceptingMessage: true,
                messages: []
            })
            await newUser.save()
        }
        // send verification email
        const emailResponse = await sendVerificationEmail(email, username, verifyCode)
        if (!emailResponse.success) {
            return Response.json({
                success: false,
                message: emailResponse.message

            }, { status: 500, })
        }

        return Response.json({
            success: true,
            message: 'User Registered SuccessFully. Please Verify your email'

        }, { status: 201 })
    } catch (error) {
        console.error('Error registering user', error)
        return Response.json(
            {
                success: false,
                message: 'Error Registering User'
            },
            {
                status: 500
            }
        )
    }
}