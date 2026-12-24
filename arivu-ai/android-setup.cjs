const fs=require('node:fs');const path=require('node:path');
const root=path.join(process.cwd(),'android');
const manifest=path.join(root,'app/src/main/AndroidManifest.xml');
let xml=fs.readFileSync(manifest,'utf8');
if(!xml.includes('android.intent.action.SEND')){
 const filters=`
        <intent-filter><action android:name="android.intent.action.SEND"/><category android:name="android.intent.category.DEFAULT"/><data android:mimeType="text/plain"/></intent-filter>
        <intent-filter><action android:name="android.intent.action.SEND"/><category android:name="android.intent.category.DEFAULT"/><data android:mimeType="image/*"/></intent-filter>
        <intent-filter><action android:name="android.intent.action.SEND"/><category android:name="android.intent.category.DEFAULT"/><data android:mimeType="video/*"/></intent-filter>
        <intent-filter><action android:name="android.intent.action.SEND"/><category android:name="android.intent.category.DEFAULT"/><data android:mimeType="application/pdf"/></intent-filter>`;
 xml=xml.replace(/(<activity[^>]*android:name="\.MainActivity"[^>]*>)/,'$1'+filters);
}
if(!xml.includes('android.permission.RECORD_AUDIO'))xml=xml.replace('<application','<uses-permission android:name="android.permission.RECORD_AUDIO"/><application');
if(!xml.includes('android.permission.INTERNET'))xml=xml.replace('<application','<uses-permission android:name="android.permission.INTERNET"/><application');
fs.writeFileSync(manifest,xml);
const javaRoot=path.join(root,'app/src/main/java/in/thamaraiselvan/arivuai');fs.mkdirSync(javaRoot,{recursive:true});
fs.writeFileSync(path.join(javaRoot,'ArivuBridgePlugin.java'),`package in.thamaraiselvan.arivuai;
import android.content.Intent;import android.net.Uri;import android.database.Cursor;import android.provider.OpenableColumns;
import com.getcapacitor.JSObject;import com.getcapacitor.Plugin;import com.getcapacitor.PluginCall;import com.getcapacitor.PluginMethod;import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;import java.io.FileOutputStream;import java.io.InputStream;
@CapacitorPlugin(name="ArivuBridge") public class ArivuBridgePlugin extends Plugin {
 @PluginMethod public void getSharedContent(PluginCall call) {
  Intent intent=getActivity().getIntent();JSObject out=new JSObject();String text=intent==null?null:intent.getStringExtra(Intent.EXTRA_TEXT);if(text!=null)out.put("text",text);
  Uri uri=intent==null?null:(Uri)intent.getParcelableExtra(Intent.EXTRA_STREAM);
  if(uri!=null){String mime=getContext().getContentResolver().getType(uri);out.put("mimeType",mime==null?"application/octet-stream":mime);String name="பகிரப்பட்ட-கோப்பு";
   try(Cursor c=getContext().getContentResolver().query(uri,null,null,null,null)){if(c!=null&&c.moveToFirst()){int i=c.getColumnIndex(OpenableColumns.DISPLAY_NAME);if(i>=0)name=c.getString(i);}}catch(Exception ignored){}
   try(InputStream in=getContext().getContentResolver().openInputStream(uri)){File target=File.createTempFile("arivu-share-",".bin",getContext().getCacheDir());try(FileOutputStream outFile=new FileOutputStream(target)){byte[] buf=new byte[8192];int n;long total=0;while((n=in.read(buf))>0){total+=n;if(total>100L*1024*1024)throw new Exception("கோப்பு 100 MB-ஐ விட பெரியது");outFile.write(buf,0,n);}}out.put("fileUrl",getBridge().getLocalUrl(target.getAbsolutePath()));out.put("fileName",name);}
   catch(Exception e){call.reject("பகிரப்பட்ட கோப்பைப் படிக்க முடியவில்லை: "+e.getMessage());return;}
  }call.resolve(out);
 }
}`);
const activity=path.join(javaRoot,'MainActivity.java');if(!fs.existsSync(activity))throw new Error('MainActivity.java not found: '+activity);
let s=fs.readFileSync(activity,'utf8');
if(!s.includes('ArivuBridgePlugin')){
 s=s.replace('package in.thamaraiselvan.arivuai;','package in.thamaraiselvan.arivuai;\\nimport in.thamaraiselvan.arivuai.ArivuBridgePlugin;');
 s=s.replace('public class MainActivity extends BridgeActivity {','public class MainActivity extends BridgeActivity {\\n @Override public void onCreate(android.os.Bundle savedInstanceState){registerPlugin(ArivuBridgePlugin.class);super.onCreate(savedInstanceState); }');
 fs.writeFileSync(activity,s);
}
console.log('ARIVU Android share receiver installed.');
