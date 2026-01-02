import { Injectable, signal } from "@angular/core";

export interface User{
  name:string,
  email:string,
  password:string,
  image?:string,
}



export interface SignupData{
  name:string,
  email:string,
  password:string,
  imageFile:File|null, //setting file
}




@Injectable({providedIn:'root'})
export class AuthService{
  private readonly userskey='ureadonly';
  private readonly loggedIn=signal(false);
  private readonly currentUser = signal<Omit<User,'password'>|null>(null);

  constructor(){
  }

  // ---------- SIGNUP ----------
  //using async bcz some work takes time
  //promise used to handle that waiting time
  //I promise I’ll give you the result later.
  async signup(signupData:SignupData): Promise<{success:boolean;message:string,user?:any}>{
    try {
      const {name,email,password,imageFile}=signupData;
      if(!name||!email||!password){
        console.error('Missing required Fiedls');
        return{success:false,message:"All fields are required"};
      }
      const users=this.getUsers();
      if(users.some((u)=>u.email===email)){
        return{success:false,message:'Email already Exists'};
      }
      
      //converting image to base64
      let imageBase64:string|undefined;
      if(imageFile){
        imageBase64=await this.fileToBase64(imageFile);//stroring the file as a string
        console.log('Image converted, base64 length:', imageBase64?.length);
      }
//hashing password using a simple hashing algo
const hashedPassword=this.simpleHash(password);

const newUser:User={
  name,
  email,
  password:hashedPassword,
  image:imageBase64,
}

users.push(newUser);

localStorage.setItem(this.userskey,JSON.stringify(users));
//destructuring data
const{password:_,...safeUser}=newUser;
this.loggedIn.set(true);
this.currentUser.set(safeUser);

sessionStorage.setItem('loggedIn','true');
sessionStorage.setItem('currentUser',JSON.stringify(safeUser));

   // Restore image if exists
      if(imageBase64){
        localStorage.setItem('userImage',imageBase64);
      }

      return{
        success:true,
        message:'SignUp successful',
        user:safeUser,
      };

    } catch (error) {      console.error('=== AUTH SERVICE: SIGNUP ERROR ===', error);
      return { success: false, message: 'Error during signup' };
     }
  }


  //------------ASYNC LOGIN--------------------
  async login(email:string,password:string):Promise<{success:boolean,message:string,user?:any}>{
    try {
      const users=this.getUsers();
    const user=users.find((u)=>u.email===email);
    if(!user){
      return{success:false,message:'User not found'}
    }

    const hashedPassword=this.simpleHash(password);
    if(user.password!==hashedPassword){
      return{success:false,message:'Invalid password'};
    }

    const{password:_,...safeUser}=user;

    this.loggedIn.set(true);
    this.currentUser.set(safeUser);

    sessionStorage.setItem('loggedIn','true');
    sessionStorage.setItem('currentUser',JSON.stringify(safeUser));

    if(user.image){
      localStorage.setItem('userImage',user.image);
    }

    return{
      success:true,message:'Login successful',user:safeUser,
    };
    } catch (error) {
       console.error('=== AUTH SERVICE: LOGIN ERROR ===', error);
      return { success: false, message: 'Error during login' };
    }
  }

  
  //--------  HASHING PASSWORD -----------
 private  simpleHash(password:string):string{
  let hash=0;
  if(!password){
    return '0';
  }
  for(let i=0;i<password.length;i++){
    const char=password.codePointAt(i)??0; //codePointAt converts character to a ascii number
    hash=(hash<<5)-hash+char;
    //hash << n  =  hash × 2ⁿ
    hash=Math.trunc(hash);
    //Math.trunc() removes the decimal part of a number.
  }
  const result=Math.abs(hash).toString(16);
  //toString-> Converts a number into a string in a specific number system. 16->hexadecimal system
  return result;
}

  //--------  FILE TO BASE 64-----------
  private async fileToBase64(file:File):Promise<string>{
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.readAsDataURL(file);
      reader.onload=()=>resolve(reader.result as string);
      reader.onerror=()=>{
        reject(new Error(`FileReader failed for file: ${file.name}`))
      };
    });
  }

// ------STORAGE-------
private getUsers():User[]{
  const usersStr=localStorage.getItem(this.userskey);
  return usersStr?JSON.parse(usersStr):[]
}
//----------LOGOUT---
logout(){
  this.loggedIn.set(false);
  this.currentUser.set(null);

  sessionStorage.removeItem('loggedIn');
  sessionStorage.removeItem('currentUser');
  sessionStorage.removeItem('userImage');
}

  restoreSession() {
    const loggedIn = sessionStorage.getItem('loggedIn') === 'true';
    const userStr = sessionStorage.getItem('currentUser');

    this.loggedIn.set(loggedIn);
    this.currentUser.set(userStr ? JSON.parse(userStr) : null);
  }

    // ---------- GETTERS ----------
  isLoggedIn() {
    return this.loggedIn();
  }

  getCurrentUser() {
    return this.currentUser();
  }

  getAllUsers(): User[] {
    return this.getUsers();
  }

  public getUserImage(): string | null {
    return localStorage.getItem('userImage');
  }

}