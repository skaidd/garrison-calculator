using System;
using System.Text;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
class UpdateChecks {
 static Type t;
 static int checks;
 static object Call(string m, params object[] a){
  return t.GetMethod(m,BindingFlags.Static|BindingFlags.NonPublic).Invoke(null,a);
 }
 static void Check(bool ok){if(!ok)throw new Exception("Failed "+(checks+1)); checks++;}
 static void Reject(Action a){
  try{a();}catch(TargetInvocationException e){Check(e.InnerException is InvalidOperationException);return;}
  throw new Exception("Unexpected acceptance");
 }
 static byte[] B(string s){return Encoding.UTF8.GetBytes(s);}
 static void Main(string[] args){
  t=Assembly.LoadFile(Path.GetFullPath(args[0])).GetType("AppUpdate");
  string h=new string('a',64);
  string n="GarrisonCalculator-v1.0.5-";
  string pure=n+"Calculator-Only.exe",setup=n+"Setup.exe";
  string list=h+"  "+pure+"\r\n"+h+"  "+setup+"\r\n";
  string json="{\"tag_name\":\"v1.0.5\",\"draft\":false,\"prerelease\":false,\"assets\":[],\"body\":\"感谢高效雅雅作者授权使用其识别代码。\"}";
  var r=(Dictionary<string,object>)Call("ParseRelease",B(json));
  Check((string)r["body"]=="感谢高效雅雅作者授权使用其识别代码。");
  Reject(()=>Call("ParseRelease",new byte[]{255,255}));
  Reject(()=>Call("ParseRelease",B("{}")));
  foreach(string ed in new[]{"Calculator-Only","Setup"}){
   var a=(Dictionary<string,object>)Call("FromChecksums",B(list),"1.0.4",ed);
   Check((string)a["name"]==n+ed+".exe" && (string)a["digest"]=="sha256:"+h);
   Check(Call("FromChecksums",B(list),"1.0.5",ed)==null);
   Check(Call("FromChecksums",B(list),"1.0.6",ed)==null);
   r["assets"]=new object[]{a};
   Check(Call("FindUpdate",r,"1.0.4",ed)==a);
   a["digest"]="";Reject(()=>Call("FindUpdate",r,"1.0.4",ed));
   a["digest"]="sha256:"+h;a["browser_download_url"]="https://example.org/"+pure;
   Reject(()=>Call("FindUpdate",r,"1.0.4",ed));
  }
  foreach(var s in new[]{"",list+list,list.Replace(setup,setup.Replace("1.0.5","1.0.6")),list.Replace(h,"1234"),list.Replace(pure,"../"+pure),h+"  "+setup})
   Reject(()=>Call("FromChecksums",B(s),"1.0.4","Calculator-Only"));
  Check(!(bool)Call("VerifyPayload",args[0],"sha256:"+h));
  Console.WriteLine("PASS update checks "+checks);
 }
}
