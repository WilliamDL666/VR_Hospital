// WebView2 renders a stereo pair into an app-owned buffer. SteamVR owns all
// device, display and timing calls. No browser WebXR session is involved.
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <wrl.h>
#include <shellapi.h>
#include <shlobj.h>
#include <d3d11.h>
#include <dxgi.h>
#include <atomic>
#include <thread>
#include <string>
#include <algorithm>
#include <fstream>
#include <filesystem>
#include "WebView2.h"
#include "openvr.h"
using namespace Microsoft::WRL;
using std::wstring;
using namespace vr;
namespace fs=std::filesystem;
static HWND win;
static ComPtr<ICoreWebView2Controller> ctrl;
static ComPtr<ICoreWebView2> web;
static ComPtr<ICoreWebView2Environment12> env;
static ComPtr<ICoreWebView2SharedBuffer> buffer;
static fs::path stateDir;
static wstring startUrl;
static BYTE* data=nullptr;
static std::thread worker;
static std::atomic_bool runVR(false);
enum State{Free,Posted,Ready};
static std::atomic<int> state{Free};
static int width=1792,height=960;
constexpr UINT PoseMsg=WM_APP+1,DoneMsg=WM_APP+2,CountMsg=WM_APP+3;
constexpr UINT Pixels=512;
static void fit(){
 if(ctrl){RECT rc;GetClientRect(win,&rc);if(rc.right>0&&rc.bottom>0)ctrl->put_Bounds(rc);}
}
static void problem(HRESULT hr,const wchar_t* msg){
 if(FAILED(hr)){wstring s=wstring(msg)+L"\n错误码 "+std::to_wstring((unsigned)hr);MessageBoxW(win,s.c_str(),L"手术护理实训",MB_OK|MB_ICONWARNING);PostMessage(win,WM_CLOSE,0,0);}
}
static void copyPose(float* f,const HmdMatrix34_t& p){memcpy(f,&p,sizeof(p));}
static bool controller(IVRSystem* hmd,TrackedDevicePose_t* poses,int side,float* dst){
 auto id=hmd->GetTrackedDeviceIndexForControllerRole(side?TrackedControllerRole_RightHand:TrackedControllerRole_LeftHand);
 dst[0]=0;
 if(id>=k_unMaxTrackedDeviceCount||!poses[id].bPoseIsValid)return false;
 dst[0]=1;copyPose(dst+1,poses[id].mDeviceToAbsoluteTracking);
 VRControllerState_t pad={};hmd->GetControllerState(id,&pad,sizeof(pad));
 float x=pad.rAxis[0].x,y=pad.rAxis[0].y;
 for(int a=0;a<5;a++){
  auto kind=hmd->GetInt32TrackedDeviceProperty(id,ETrackedDeviceProperty(Prop_Axis0Type_Int32+a));
  if(kind==k_eControllerAxis_Joystick){x=pad.rAxis[a].x;y=pad.rAxis[a].y;break;}
 }
 dst[13]=x;dst[14]=-y;
 dst[15]=(pad.ulButtonPressed&ButtonMaskFromId(k_EButton_SteamVR_Trigger))?1:pad.rAxis[1].x;
 dst[16]=(pad.ulButtonPressed&ButtonMaskFromId(k_EButton_Grip))?1:pad.rAxis[2].x;
 return true;
}
static int render(IVRSystem* sys,std::ofstream& log){
 auto comp=VRCompositor();if(!comp)return 11;
 comp->SetTrackingSpace(TrackingUniverseStanding);
 int idx=-1;sys->GetDXGIOutputInfo(&idx);
 ComPtr<IDXGIFactory1> factory;ComPtr<IDXGIAdapter> gpu;
 if(idx>=0&&SUCCEEDED(CreateDXGIFactory1(IID_PPV_ARGS(&factory))))factory->EnumAdapters(idx,&gpu);
 ComPtr<ID3D11Device> d;ComPtr<ID3D11DeviceContext> ctx;
 HRESULT hr=D3D11CreateDevice(gpu.Get(),gpu?D3D_DRIVER_TYPE_UNKNOWN:D3D_DRIVER_TYPE_HARDWARE,
  nullptr,D3D11_CREATE_DEVICE_BGRA_SUPPORT,nullptr,0,D3D11_SDK_VERSION,&d,nullptr,&ctx);
 log<<"D3D adapter "<<idx<<" result "<<hr<<" stereo "<<width<<"x"<<height<<std::endl;
 if(FAILED(hr))return 12;
 D3D11_TEXTURE2D_DESC td={};td.Width=width;td.Height=height;td.MipLevels=td.ArraySize=1;
 td.Format=DXGI_FORMAT_R8G8B8A8_UNORM;td.SampleDesc.Count=1;
 td.BindFlags=D3D11_BIND_SHADER_RESOURCE|D3D11_BIND_RENDER_TARGET;td.MiscFlags=D3D11_RESOURCE_MISC_SHARED;
 ComPtr<ID3D11Texture2D> tex;
 if(FAILED(d->CreateTexture2D(&td,nullptr,&tex)))return 13;
 auto f=reinterpret_cast<float*>(data);
 for(int e=0;e<2;e++){
  const auto eye=EVREye(e);auto b=f+12+16*e;
  copyPose(b,sys->GetEyeToHeadTransform(eye));
  sys->GetProjectionRaw(eye,b+12,b+13,b+14,b+15);
 }
 VRTextureWithPose_t image={};image.handle=tex.Get();image.eType=TextureType_DirectX;
 image.eColorSpace=ColorSpace_Gamma;
 VRTextureBounds_t halves[2]={{0,1,.5f,0},{.5f,1,1,0}};
 TrackedDevicePose_t pose[k_unMaxTrackedDeviceCount]={};
 int received=0,success=0,failed=0,hands=0;
 ULONGLONG start=GetTickCount64(),lastBuffer=start,lastStats=start;
 while(runVR){
  VREvent_t ev;
  while(sys->PollNextEvent(&ev,sizeof(ev))){
   if(ev.eventType==VREvent_Quit){sys->AcknowledgeQuit_Exiting();return 0;}
  }
  if(comp->WaitGetPoses(pose,k_unMaxTrackedDeviceCount,nullptr,0)!=VRCompositorError_None){Sleep(12);continue;}
  if(state.load()==Ready){
   ctx->UpdateSubresource(tex.Get(),0,nullptr,data+Pixels,width*4,0);
   memcpy(&image.mDeviceToAbsoluteTracking,f,48);lastBuffer=GetTickCount64();
   ++received;state=Free;
   if(received==1||received==45){
    int lit=0,delta=0;auto rgb=data+Pixels;
    for(int y=8;y<height;y+=29)for(int x=8;x<width/2;x+=31){
     auto p=rgb+4*(width*y+x);lit+=int(p[1]>24);delta+=int(p[1]!=p[1+width*2]);
    }
    log<<"Stereo pair "<<received<<" visible samples "<<lit<<" different pixels "<<delta<<std::endl;
   }
  }
  if(state.load()==Free&&pose[0].bPoseIsValid){
   copyPose(f,pose[0].mDeviceToAbsoluteTracking);
   hands=int(controller(sys,pose,0,f+44))+int(controller(sys,pose,1,f+64));
   state=Posted;PostMessage(win,PoseMsg,0,0);
  }
  if(received){
   auto l=comp->Submit(Eye_Left,&image,&halves[0],Submit_TextureWithPose);
   auto r=comp->Submit(Eye_Right,&image,&halves[1],Submit_TextureWithPose);
   ctx->Flush();comp->PostPresentHandoff();
   if(l||r){if(!failed)log<<"Submit error "<<l<<" "<<r<<std::endl;if(++failed>60)return 1000+int(l?l:r);}
   else{success++;failed=0;}
  }
  auto now=GetTickCount64();
  if(now-lastStats>=2500){
   log<<"Game frames "<<received<<" accepted pairs "<<success<<" controllers "<<hands<<" HMD "<<int(pose[0].bPoseIsValid)<<std::endl;
   PostMessage(win,CountMsg,success,hands);lastStats=now;
  }
  if(now-lastBuffer>20000)return pose[0].bPoseIsValid?14:15;
 }
 return 0;
}
static void steam(){
 std::ofstream log(stateDir/L"stereo.log",std::ios::trunc);
 EVRInitError error=VRInitError_None;
 auto sys=VR_Init(&error,VRApplication_Scene);
 int code=(int)error;
 log<<"VR_Init "<<code<<std::endl;
 if(sys&&error==VRInitError_None){code=render(sys,log);VR_Shutdown();}
 runVR=false;PostMessage(win,DoneMsg,code,0);
}
static void handle(const wstring& msg){
 if(msg==L"exit"){runVR=false;return;}
 if(msg==L"frame"&&state.load()==Posted){state=Ready;return;}
 if(msg==L"drop"&&state.load()==Posted){state=Free;return;}
 if(msg==L"nativeReady"){web->PostWebMessageAsString(L"online");return;}
 if((msg==L"start"||msg==L"high"||msg==L"uhd")&&!worker.joinable()){
  // Side-by-side 4K UHD. Each half is a distinct 1920 x 2160 projection.
  width=msg==L"uhd"?3840:msg==L"high"?2304:1792;
  height=msg==L"uhd"?2160:msg==L"high"?1248:960;
  buffer.Reset();data=nullptr;
  ComPtr<ICoreWebView2_17> v;
  if(FAILED(web.As(&v))||FAILED(env->CreateSharedBuffer(Pixels+width*height*4,&buffer))||
     FAILED(buffer->get_Buffer(&data))){web->PostWebMessageAsString(L"exit:16");return;}
  wstring info=L"{\"w\":"+std::to_wstring(width)+L",\"h\":"+std::to_wstring(height)+L"}";
  if(FAILED(v->PostSharedBufferToScript(buffer.Get(),COREWEBVIEW2_SHARED_BUFFER_ACCESS_READ_WRITE,info.c_str()))){
   web->PostWebMessageAsString(L"exit:17");return;
  }
  state=Free;runVR=true;worker=std::thread(steam);
 }
}
static LRESULT CALLBACK windowProc(HWND w,UINT m,WPARAM a,LPARAM b){
 switch(m){
 case WM_SIZE:fit();return 0;
 case PoseMsg:if(runVR&&web)web->PostWebMessageAsString(L"pose");return 0;
 case CountMsg:if(runVR){
   auto title=L"手术护理实训 · SteamVR 直连 · "+std::to_wstring(width)+L"×"+std::to_wstring(height)+L" · 已送达 "+std::to_wstring(a)+L" 帧 · 手柄 "+std::to_wstring(b);
   SetWindowTextW(w,title.c_str());}return 0;
 case DoneMsg:
  if(worker.joinable())worker.join();
  if(web)web->PostWebMessageAsString((L"exit:"+std::to_wstring(a)).c_str());
  SetWindowTextW(w,L"手术护理实训 · SteamVR 直连");return 0;
 case WM_CLOSE:runVR=false;DestroyWindow(w);return 0;
 case WM_DESTROY:PostQuitMessage(0);return 0;
 }
 return DefWindowProcW(w,m,a,b);
}
static HRESULT created(HRESULT result,ICoreWebView2Controller* obj){
 if(FAILED(result)){problem(result,L"无法打开游戏窗口");return S_OK;}
 ctrl=obj;ctrl->get_CoreWebView2(&web);fit();ctrl->put_IsVisible(TRUE);
 EventRegistrationToken token;
 web->add_NavigationStarting(Callback<ICoreWebView2NavigationStartingEventHandler>(
 [](auto*,ICoreWebView2NavigationStartingEventArgs* arg)->HRESULT{
  LPWSTR uri=nullptr;arg->get_Uri(&uri);bool allow=uri&&startUrl==uri;CoTaskMemFree(uri);
  if(!allow)arg->put_Cancel(TRUE);
  else if(runVR)runVR=false;
  return S_OK;
 }).Get(),&token);
 web->add_NewWindowRequested(Callback<ICoreWebView2NewWindowRequestedEventHandler>(
 [](auto*,ICoreWebView2NewWindowRequestedEventArgs* arg)->HRESULT{arg->put_Handled(TRUE);return S_OK;}).Get(),&token);
 web->add_WebMessageReceived(Callback<ICoreWebView2WebMessageReceivedEventHandler>(
 [](auto*,ICoreWebView2WebMessageReceivedEventArgs* arg)->HRESULT{
  LPWSTR uri=nullptr,msg=nullptr;
  arg->get_Source(&uri);
  if(uri&&startUrl==uri&&SUCCEEDED(arg->TryGetWebMessageAsString(&msg))&&msg)handle(msg);
  CoTaskMemFree(uri);CoTaskMemFree(msg);return S_OK;
 }).Get(),&token);
 return web->Navigate(startUrl.c_str());
}
int WINAPI wWinMain(HINSTANCE inst,HINSTANCE,PWSTR cmd,int){
 const wstring prefix=L"http://127.0.0.1:18340/";
 startUrl=cmd;
 if(startUrl.size()!=prefix.size()+33||startUrl.compare(0,prefix.size(),prefix)||
    startUrl.back()!='/'||startUrl.substr(prefix.size(),32).find_first_not_of(L"abcdef0123456789")!=wstring::npos)return 1;
 startUrl+=L"#steamvr";
 SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
 CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
 PWSTR home=nullptr;SHGetKnownFolderPath(FOLDERID_LocalAppData,0,nullptr,&home);
 if(!home)return 2;
 stateDir=fs::path(home)/L"NursingPico";CoTaskMemFree(home);fs::create_directories(stateDir);
 WNDCLASSW wc={};wc.lpfnWndProc=windowProc;wc.hInstance=inst;wc.lpszClassName=L"TrainingStereo";
 wc.hCursor=LoadCursor(nullptr,IDC_ARROW);wc.hbrBackground=(HBRUSH)GetStockObject(BLACK_BRUSH);
 wc.hIcon=LoadIcon(inst,MAKEINTRESOURCE(1));RegisterClassW(&wc);
 win=CreateWindowW(wc.lpszClassName,L"手术护理实训 · SteamVR 直连",WS_OVERLAPPEDWINDOW,
  CW_USEDEFAULT,CW_USEDEFAULT,1250,820,nullptr,nullptr,inst,nullptr);
 ShowWindow(win,SW_MAXIMIZE);UpdateWindow(win);
 HRESULT hr=CreateCoreWebView2EnvironmentWithOptions(nullptr,(stateDir/L"WebView").c_str(),nullptr,
  Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
   [](HRESULT code,ICoreWebView2Environment* e)->HRESULT{
    if(FAILED(code)||!e||FAILED(e->QueryInterface(IID_PPV_ARGS(&env)))){
     problem(E_FAIL,L"请更新 Microsoft Edge WebView2 运行时");return S_OK;
    }
    return e->CreateCoreWebView2Controller(win,Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(created).Get());
   }).Get());
 problem(hr,L"WebView2 初始化失败");
 MSG msg;while(GetMessage(&msg,nullptr,0,0)>0){TranslateMessage(&msg);DispatchMessage(&msg);}
 runVR=false;if(worker.joinable())worker.join();
 if(ctrl)ctrl->Close();web.Reset();ctrl.Reset();buffer.Reset();env.Reset();
 CoUninitialize();return 0;
}
